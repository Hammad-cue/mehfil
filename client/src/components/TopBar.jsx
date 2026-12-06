import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function TopBar({ back = '/', backLabel = 'Back', children }) {
  return (
    <div className="top-bar">
      <Link to={back} className="icon-btn surface" aria-label={backLabel}>
        <ArrowLeft size={20} strokeWidth={2.2} aria-hidden="true" />
      </Link>
      {children}
    </div>
  );
}
