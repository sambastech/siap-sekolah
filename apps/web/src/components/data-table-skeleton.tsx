import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

type DataTableSkeletonProps = {
  headers: { id: string; header: string }[];
  selectable: boolean;
};

export function DataTableSkeleton({ headers, selectable }: DataTableSkeletonProps) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow className="bg-secondary/60 hover:bg-secondary/60">
            {selectable && <TableHead className="w-10" />}
            {headers.map((col) => (
              <TableHead key={col.id}>{col.header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 6 }).map((_, rIdx) => (
            <TableRow key={rIdx}>
              {selectable && (
                <TableCell>
                  <Skeleton className="size-4" />
                </TableCell>
              )}
              {headers.map((col) => (
                <TableCell key={col.id}>
                  <Skeleton className="h-4 w-full max-w-[160px]" />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
