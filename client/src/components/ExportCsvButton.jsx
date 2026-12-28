import { useState } from 'react';
import { Download } from 'lucide-react';
import { getErrorMessage, getItemsCsv } from '../services/itemsApi';
import { toApiParams } from '../utils/filters';

/**
 * Downloads the CSV file made by the server, with the same search and sorting as on screen.
 * The request goes through axios instead of a plain link, so a failure can be shown on the page.
 */
const ExportCsvButton = ({ filters, disabled, onError }) => {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    onError(null);
    try {
      const blob = await getItemsCsv(toApiParams(filters));
      // A Blob has no address, so we create a temporary one and click a link to it
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'inventory.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      onError(getErrorMessage(err, 'The CSV file could not be created.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className="btn" onClick={handleClick} disabled={disabled || busy}>
      <Download className="size-4" />
      {busy ? 'Exporting...' : 'Export CSV'}
    </button>
  );
};

export default ExportCsvButton;
