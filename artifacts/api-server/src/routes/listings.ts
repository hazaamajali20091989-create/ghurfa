import { getAuth } from "@clerk/express";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  lte,
  or,
  sql,
  sum,
} from "drizzle-orm";
import { Router, type IRouter, type Request, type Response } from "express";
import {
  CreateInquiryBody,
  CreateInquiryParams,
  CreateInquiryResponse,
  CreateListingBody,
  CreateListingResponse,
  DeleteListingParams,
  GetListingParams,
  GetListingResponse,
  GetMyFavoritesResponse,
  GetMyInquiriesResponse,
  GetMyListingsResponse,
  GetOwnerDashboardResponse,
  ListListingsQueryParams,
  ListListingsResponse,
  RemoveFavoriteParams,
  SaveFavoriteParams,
  UpdateListingBody,
  UpdateListingParams,
  UpdateListingResponse,
} from "@workspace/api-zod";
import {
  db,
  favoritesTable,
  inquiriesTable,
  listingsTable,
  type Listing as ListingRow,
} from "@workspace/db";

const router: IRouter = Router();

function toApiListing(row: ListingRow) {
  return {
    ...row,
    priceJod: Number(row.priceJod),
    rating: Number(row.rating),
  };
}

function getUserId(
  req: Request,
  res: Response,
): string | null {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "يجب تسجيل الدخول لإكمال هذه الخطوة." });
    return null;
  }
  return userId;
}

router.get("/listings", async (req, res): Promise<void> => {
  const rawFurnished = req.query.furnished;
  const query = ListListingsQueryParams.safeParse({
    ...req.query,
    ...(typeof rawFurnished === "string"
      ? { furnished: rawFurnished === "true" }
      : {}),
  });
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const filters = query.data;
  const conditions = [eq(listingsTable.available, true)];
  if (filters.city) conditions.push(eq(listingsTable.city, filters.city));
  if (filters.area) conditions.push(eq(listingsTable.area, filters.area));
  if (filters.type) conditions.push(eq(listingsTable.type, filters.type));
  if (filters.furnished !== undefined) {
    conditions.push(eq(listingsTable.furnished, filters.furnished));
  }
  if (filters.maxPrice !== undefined) {
    conditions.push(lte(listingsTable.priceJod, String(filters.maxPrice)));
  }
  if (filters.q?.trim()) {
    const search = `%${filters.q.trim().replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(
      or(
        ilike(listingsTable.title, search),
        ilike(listingsTable.description, search),
        ilike(listingsTable.city, search),
        ilike(listingsTable.area, search),
      )!,
    );
  }

  const sorting =
    filters.sort === "price_asc"
      ? asc(listingsTable.priceJod)
      : filters.sort === "price_desc"
        ? desc(listingsTable.priceJod)
        : desc(listingsTable.createdAt);
  const rows = await db
    .select()
    .from(listingsTable)
    .where(and(...conditions))
    .orderBy(sorting);
  res.json(ListListingsResponse.parse(rows.map(toApiListing)));
});

router.post("/listings", async (req, res): Promise<void> => {
  const userId = getUserId(req, res);
  if (!userId) return;

  const parsed = CreateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [row] = await db
    .insert(listingsTable)
    .values({
      ...parsed.data,
      ownerId: userId,
      priceJod: String(parsed.data.priceJod),
    })
    .returning();
  res.status(201).json(CreateListingResponse.parse(toApiListing(row)));
});

router.get("/listings/:listingId", async (req, res): Promise<void> => {
  const params = GetListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .update(listingsTable)
    .set({ views: sql`${listingsTable.views} + 1` })
    .where(
      and(
        eq(listingsTable.id, params.data.listingId),
        eq(listingsTable.available, true),
      ),
    )
    .returning();
  if (!row) {
    res.status(404).json({ error: "المكان غير متاح أو غير موجود." });
    return;
  }
  res.json(GetListingResponse.parse(toApiListing(row)));
});

router.patch("/listings/:listingId", async (req, res): Promise<void> => {
  const userId = getUserId(req, res);
  if (!userId) return;

  const params = UpdateListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { priceJod, ...otherChanges } = parsed.data;
  const changes: Partial<typeof listingsTable.$inferInsert> = {
    ...otherChanges,
    ...(priceJod !== undefined ? { priceJod: String(priceJod) } : {}),
  };
  const [row] = await db
    .update(listingsTable)
    .set(changes)
    .where(
      and(
        eq(listingsTable.id, params.data.listingId),
        eq(listingsTable.ownerId, userId),
      ),
    )
    .returning();
  if (!row) {
    res.status(404).json({ error: "الإعلان غير موجود أو لا تملك صلاحية تعديله." });
    return;
  }
  res.json(UpdateListingResponse.parse(toApiListing(row)));
});

router.delete("/listings/:listingId", async (req, res): Promise<void> => {
  const userId = getUserId(req, res);
  if (!userId) return;

  const params = DeleteListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .delete(listingsTable)
    .where(
      and(
        eq(listingsTable.id, params.data.listingId),
        eq(listingsTable.ownerId, userId),
      ),
    )
    .returning({ id: listingsTable.id });
  if (!row) {
    res.status(404).json({ error: "الإعلان غير موجود أو لا تملك صلاحية حذفه." });
    return;
  }
  res.sendStatus(204);
});

router.get("/me/listings", async (req, res): Promise<void> => {
  const userId = getUserId(req, res);
  if (!userId) return;
  const rows = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.ownerId, userId))
    .orderBy(desc(listingsTable.createdAt));
  res.json(GetMyListingsResponse.parse(rows.map(toApiListing)));
});

router.get("/me/dashboard", async (req, res): Promise<void> => {
  const userId = getUserId(req, res);
  if (!userId) return;

  const [listingSummary] = await db
    .select({
      activeListings: count(),
      totalViews: sum(listingsTable.views),
    })
    .from(listingsTable)
    .where(
      and(
        eq(listingsTable.ownerId, userId),
        eq(listingsTable.available, true),
      ),
    );
  const [inquirySummary] = await db
    .select({ inquiries: count() })
    .from(inquiriesTable)
    .where(eq(inquiriesTable.ownerId, userId));

  res.json(
    GetOwnerDashboardResponse.parse({
      activeListings: Number(listingSummary?.activeListings ?? 0),
      totalViews: Number(listingSummary?.totalViews ?? 0),
      inquiries: Number(inquirySummary?.inquiries ?? 0),
    }),
  );
});

router.get("/me/inquiries", async (req, res): Promise<void> => {
  const userId = getUserId(req, res);
  if (!userId) return;
  const rows = await db
    .select({
      id: inquiriesTable.id,
      listingId: inquiriesTable.listingId,
      listingTitle: listingsTable.title,
      message: inquiriesTable.message,
      contactEmail: inquiriesTable.contactEmail,
      createdAt: inquiriesTable.createdAt,
    })
    .from(inquiriesTable)
    .innerJoin(listingsTable, eq(inquiriesTable.listingId, listingsTable.id))
    .where(eq(inquiriesTable.ownerId, userId))
    .orderBy(desc(inquiriesTable.createdAt));
  res.json(GetMyInquiriesResponse.parse(rows));
});

router.get("/me/favorites", async (req, res): Promise<void> => {
  const userId = getUserId(req, res);
  if (!userId) return;
  const rows = await db
    .select({
      listing: listingsTable,
    })
    .from(favoritesTable)
    .innerJoin(listingsTable, eq(favoritesTable.listingId, listingsTable.id))
    .where(eq(favoritesTable.ownerId, userId))
    .orderBy(desc(favoritesTable.createdAt));
  res.json(GetMyFavoritesResponse.parse(rows.map(({ listing }) => toApiListing(listing))));
});

router.put("/me/favorites/:listingId", async (req, res): Promise<void> => {
  const userId = getUserId(req, res);
  if (!userId) return;
  const params = SaveFavoriteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [listing] = await db
    .select({ id: listingsTable.id })
    .from(listingsTable)
    .where(
      and(
        eq(listingsTable.id, params.data.listingId),
        eq(listingsTable.available, true),
      ),
    );
  if (!listing) {
    res.status(404).json({ error: "المكان غير متاح أو غير موجود." });
    return;
  }
  await db
    .insert(favoritesTable)
    .values({ ownerId: userId, listingId: params.data.listingId })
    .onConflictDoNothing();
  res.sendStatus(204);
});

router.delete("/me/favorites/:listingId", async (req, res): Promise<void> => {
  const userId = getUserId(req, res);
  if (!userId) return;
  const params = RemoveFavoriteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db
    .delete(favoritesTable)
    .where(
      and(
        eq(favoritesTable.ownerId, userId),
        eq(favoritesTable.listingId, params.data.listingId),
      ),
    );
  res.sendStatus(204);
});

router.post(
  "/listings/:listingId/inquiries",
  async (req, res): Promise<void> => {
    const userId = getUserId(req, res);
    if (!userId) return;
    const params = CreateInquiryParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const parsed = CreateInquiryBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const [listing] = await db
      .select()
      .from(listingsTable)
      .where(
        and(
          eq(listingsTable.id, params.data.listingId),
          eq(listingsTable.available, true),
        ),
      );
    if (!listing) {
      res.status(404).json({ error: "المكان غير متاح أو غير موجود." });
      return;
    }
    if (listing.ownerId === userId) {
      res.status(400).json({ error: "لا يمكنك إرسال استفسار على إعلانك." });
      return;
    }
    const [inquiry] = await db
      .insert(inquiriesTable)
      .values({
        listingId: listing.id,
        ownerId: listing.ownerId,
        senderId: userId,
        message: parsed.data.message,
        contactEmail: parsed.data.contactEmail,
      })
      .returning();
    res
      .status(201)
      .json(
        CreateInquiryResponse.parse({
          ...inquiry,
          listingTitle: listing.title,
        }),
      );
  },
);

export default router;
