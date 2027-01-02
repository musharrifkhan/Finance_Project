import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api.js';

export default function ImportExport() {
  const client = useQueryClient();
  const upload = useMutation({
    mutationFn: async (file) => api('/api/csv/import', 'POST', { csv: await file.text() }),
    onSuccess: () => client.invalidateQueries(),
  });

  const pick = (e) => {
    const file = e.target.files[0];
    if (file) upload.mutate(file);
    e.target.value = '';
  };

  return (
    <main>
      <h1>Import & Export</h1>
      <section>
        <h2>Import CSV</h2>
        <p>Columns: date, merchant, category, amount. Expense ke liye minus lagao.</p>
        <input type="file" accept=".csv" aria-label="Choose CSV file" onChange={pick} disabled={upload.isPending} />
        {upload.data && <p>Added {upload.data.added}, skipped {upload.data.skipped} duplicates.</p>}
        <p>{upload.error?.message}</p>
      </section>
      <section>
        <h2>Backup</h2>
        <a href="/api/csv/export" download>Download all transactions</a>
      </section>
    </main>
  );
}