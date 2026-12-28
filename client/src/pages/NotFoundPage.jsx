import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <>
    <h1 className="text-2xl font-semibold">Page not found</h1>
    <p className="mt-2 mb-4 text-slate-700">There is no page at this address.</p>
    <Link to="/" className="btn">
      Go to the items
    </Link>
  </>
);

export default NotFoundPage;
