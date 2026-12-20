import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { ALL } from '@/lib/select-values';

export function PaymentFilters({
  method,
  search,
  setMethod,
  setPage,
  setSearch,
  setStatus,
  status,
}: {
  method: string;
  search: string;
  setMethod: (value: string) => void;
  setPage: (value: number) => void;
  setSearch: (value: string) => void;
  setStatus: (value: string) => void;
  status: string;
}) {
  return (
    <FilterBar>
      <SearchFilter
        id="pay-search"
        label="Cari pembayaran"
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="No. kwitansi, nama, atau NIS"
      />
      <SelectFilter
        id="pay-filter-status"
        label="Status"
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
        options={[
          { value: ALL, label: 'Semua status' },
          { value: 'VALID', label: 'Sah' },
          { value: 'VOID', label: 'Batal' },
        ]}
      />
      <SelectFilter
        id="pay-filter-method"
        label="Metode"
        value={method}
        onChange={(v) => {
          setMethod(v);
          setPage(1);
        }}
        options={[
          { value: ALL, label: 'Semua metode' },
          { value: 'CASH', label: 'Tunai' },
          { value: 'TRANSFER', label: 'Transfer' },
        ]}
      />
    </FilterBar>
  );
}
