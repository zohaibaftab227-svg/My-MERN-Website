import { Link } from 'react-router-dom';

export default function NotFound({ inAdmin = false }) {
  return (
    <div className="container-x py-24 text-center">
      <p className="font-display text-8xl font-extrabold text-marigold-500">404</p>
      <h1 className="mt-2 text-3xl font-extrabold">This page wandered off</h1>
      <p className="mx-auto mt-2 max-w-md text-ink-soft">The page you are looking for does not exist or has been moved.</p>
      <Link to={inAdmin ? '/admin' : '/'} className="btn-primary mt-6">{inAdmin ? 'Back to dashboard' : 'Back to the store'}</Link>
    </div>
  );
}
