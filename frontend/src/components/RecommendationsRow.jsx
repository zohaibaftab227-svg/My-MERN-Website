import ProductCard from './ProductCard';

export default function RecommendationsRow({ title, subtitle, products = [] }) {
  if (!products.length) return null;
  return (
    <section className="py-8">
      <div className="mb-5">
        <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.slice(0, 4).map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </section>
  );
}
