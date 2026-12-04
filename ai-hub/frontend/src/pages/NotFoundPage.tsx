import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';

export function NotFoundPage() {
  return (
    <Card className="mx-auto max-w-md">
      <CardContent className="p-8">
        <span className="font-mono text-[12px] uppercase tracking-wider text-[var(--text-muted)]">
          404
        </span>
        <h1 className="mt-2 font-display text-[24px] font-bold text-[var(--text-primary)]">
          Workspace not found
        </h1>
        <p className="mt-2 text-[14px] text-[var(--text-secondary)]">
          The requested route does not match any of the nine registered AI projects.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button variant="secondary" size="sm">
            <ArrowLeft size={15} strokeWidth={1.75} />
            <span>Back to dashboard</span>
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
