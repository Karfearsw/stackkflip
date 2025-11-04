import { router, protectedProcedure } from "@/lib/trpc";
import { z } from "zod";

export const propertiesRouter = router({
  getAll: protectedProcedure
    .input(
      z.object({
        search: z.string().optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input, ctx }) => {
      const { search, page, limit } = input;
      const skip = (page - 1) * limit;

      const where: any = {};
      if (search && search.trim()) {
        where.OR = [
          { address: { contains: search, mode: "insensitive" } },
          { city: { contains: search, mode: "insensitive" } },
          { state: { contains: search, mode: "insensitive" } },
          { zipCode: { contains: search } },
        ];
      }

      const [properties, total] = await Promise.all([
        ctx.prisma.property.findMany({
          where,
          select: {
            id: true,
            address: true,
            city: true,
            state: true,
            zipCode: true,
            listPrice: true,
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        ctx.prisma.property.count({ where }),
      ]);

      return {
        properties,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      };
    }),
});