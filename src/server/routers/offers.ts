import { z } from "zod";
import { router, protectedProcedure } from "@/lib/trpc";
import { OfferStatus } from "@prisma/client";
import { errorLogger } from "@/lib/error-logger";

export const offersRouter = router({
  getAll: protectedProcedure
    .input(
      z.object({
        propertyId: z.string().optional(),
        status: z.nativeEnum(OfferStatus).optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
      })
    )
    .query(async ({ input, ctx }) => {
      const { page, limit, propertyId, status } = input;
      const skip = (page - 1) * limit;

      const where = {
        ...(propertyId && { propertyId }),
        ...(status && { status }),
      };

      const [offers, total] = await Promise.all([
        ctx.prisma.offer.findMany({
          where,
          include: {
            property: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          skip,
          take: limit,
        }),
        ctx.prisma.offer.count({ where }),
      ]);

      return {
        offers,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      };
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const offer = await ctx.prisma.offer.findUnique({
        where: { id: input.id },
        include: {
          property: true,
        },
      });

      if (!offer) {
        throw new Error("Offer not found");
      }

      return offer;
    }),

  create: protectedProcedure
    .input(
      z.object({
        propertyId: z.string(),
        buyerName: z.string(),
        buyerEmail: z.string().optional(),
        buyerPhone: z.string().optional(),
        offerAmount: z.number().min(0),
        earnestMoney: z.number().min(0).optional(),
        closingDate: z.date().optional(),
        contingencies: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const created = await ctx.prisma.offer.create({
          data: {
            propertyId: input.propertyId,
            buyerName: input.buyerName,
            buyerEmail: input.buyerEmail,
            buyerPhone: input.buyerPhone,
            offerAmount: input.offerAmount,
            earnestMoney: input.earnestMoney,
            closingDate: input.closingDate,
            contingencies: input.contingencies,
            notes: input.notes,
            status: OfferStatus.PENDING,
          },
          include: {
            property: true,
          },
        });

        await errorLogger.info("Offer created", {
          source: "api",
          userId: ctx.session.user.id,
          context: {
            offerId: created.id,
            propertyId: created.propertyId,
            buyerName: created.buyerName,
            offerAmount: created.offerAmount,
          },
        });

        return created;
      } catch (error) {
        await errorLogger.error("Failed to create offer", {
          source: "api",
          userId: ctx.session.user.id,
          error: error as Error,
          context: input,
        });
        throw error;
      }
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        offerAmount: z.number().min(0).optional(),
        status: z.nativeEnum(OfferStatus).optional(),
        notes: z.string().optional(),
        earnestMoney: z.number().min(0).optional(),
        closingDate: z.date().optional(),
        contingencies: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...updateData } = input;
      try {
        const updated = await ctx.prisma.offer.update({
          where: { id },
          data: updateData,
          include: {
            property: true,
          },
        });

        await errorLogger.info("Offer updated", {
          source: "api",
          userId: ctx.session.user.id,
          context: {
            offerId: updated.id,
            status: updated.status,
            offerAmount: updated.offerAmount,
          },
        });

        return updated;
      } catch (error) {
        await errorLogger.error("Failed to update offer", {
          source: "api",
          userId: ctx.session.user.id,
          error: error as Error,
          context: input,
        });
        throw error;
      }
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        await ctx.prisma.offer.delete({
          where: { id: input.id },
        });

        await errorLogger.info("Offer deleted", {
          source: "api",
          userId: ctx.session.user.id,
          context: { offerId: input.id },
        });

        return { success: true };
      } catch (error) {
        await errorLogger.error("Failed to delete offer", {
          source: "api",
          userId: ctx.session.user.id,
          error: error as Error,
          context: { offerId: input.id },
        });
        throw error;
      }
    }),

  getStats: protectedProcedure.query(async ({ ctx }) => {
    const [pending, accepted, rejected, countered, withdrawn] = await Promise.all([
      ctx.prisma.offer.count({ where: { status: OfferStatus.PENDING } }),
      ctx.prisma.offer.count({ where: { status: OfferStatus.ACCEPTED } }),
      ctx.prisma.offer.count({ where: { status: OfferStatus.REJECTED } }),
      ctx.prisma.offer.count({ where: { status: OfferStatus.COUNTERED } }),
      ctx.prisma.offer.count({ where: { status: OfferStatus.WITHDRAWN } }),
    ]);

    const total = pending + accepted + rejected + countered + withdrawn;

    return {
      total,
      pending,
      accepted,
      rejected,
      countered,
      withdrawn,
      acceptanceRate: total > 0 ? (accepted / total) * 100 : 0,
    };
  }),
});