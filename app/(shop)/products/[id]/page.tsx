import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import AddToCartButton from "./AddToCartButton";

export default async function ProductPage({ params }: { params: { id: string } }) {
  const product = await prisma.product.findUnique({ where: { id: params.id, isActive: true } });
  if (!product) notFound();

  const discount = product.comparePrice ? Math.round((1 - product.price / product.comparePrice) * 100) : null;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
          {/* Image */}
          <div className="aspect-square bg-gray-50 relative">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl text-gray-200">📦</div>
            )}
            {discount && (
              <span className="absolute top-4 left-4 bg-red-500 text-white text-sm px-3 py-1 rounded-full font-medium">-{discount}%</span>
            )}
          </div>

          {/* Info */}
          <div className="p-8 flex flex-col">
            {product.category && (
              <span className="text-xs text-blue-600 font-medium mb-2">{product.category}</span>
            )}
            <h1 className="text-xl font-semibold text-gray-900 mb-4">{product.name}</h1>

            {product.description && (
              <p className="text-sm text-gray-500 mb-6 leading-relaxed">{product.description}</p>
            )}

            <div className="flex items-baseline gap-3 mb-6">
              <span className="text-2xl font-bold text-gray-900">₮{product.price.toLocaleString()}</span>
              {product.comparePrice && (
                <span className="text-base text-gray-400 line-through">₮{product.comparePrice.toLocaleString()}</span>
              )}
            </div>

            <div className="space-y-3 mt-auto">
              <AddToCartButton product={{ id: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl, affiliateUrl: product.affiliateUrl }} />
              <a
                href={product.affiliateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full text-center text-sm border border-gray-200 text-gray-600 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Amazon дээр харах ↗
              </a>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-50">
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <span>🚚</span>
                <span>Amazon-аас хүргэлттэй</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
