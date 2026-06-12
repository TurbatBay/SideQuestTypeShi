import { prisma } from "@/lib/prisma";
import { z } from "zod";

export const addressFieldsSchema = z.object({
  fullName: z.string().min(1),
  phone: z.string().min(1),
  street: z.string().min(1),
  district: z.string().min(1),
  city: z.string().min(1),
});

export type AddressFields = z.infer<typeof addressFieldsSchema>;

export async function resolveCheckoutAddress(
  userId: string,
  options: {
    addressId?: string;
    address?: AddressFields;
    saveAddress?: boolean;
  }
) {
  const { addressId, address, saveAddress } = options;

  if (addressId) {
    const existing = await prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      throw new Error("Хаяг олдсонгүй");
    }
    return existing;
  }

  if (!address) {
    throw new Error("Хаяг шаардлагатай");
  }

  const addressCount = await prisma.address.count({ where: { userId } });
  const shouldBeDefault = addressCount === 0 || saveAddress === true;

  if (shouldBeDefault && addressCount > 0) {
    await prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });
  }

  return prisma.address.create({
    data: {
      userId,
      ...address,
      isDefault: shouldBeDefault,
    },
  });
}
