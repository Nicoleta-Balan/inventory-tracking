/** Search by name or serial number and by value range. The filters live in the parent page. */
const SearchBar = ({ filters, rangeError, onChange, onClear, canClear }) => {
  const handleChange = (event) => onChange({ [event.target.name]: event.target.value });

  const rangeProps = {
    type: 'text',
    inputMode: 'decimal',
    onChange: handleChange,
    className: 'input mt-1 font-normal',
    'aria-invalid': rangeError ? true : undefined,
    'aria-describedby': rangeError ? 'range-error' : undefined,
  };

  return (
    <form role="search" className="card mb-4 p-4" onSubmit={(event) => event.preventDefault()}>
      <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-[1fr_9rem_9rem_auto]">
        <label className="col-span-2 text-sm font-medium md:col-span-1">
          Name or serial number
          <input
            type="search"
            name="search"
            maxLength={100}
            value={filters.search}
            onChange={handleChange}
            placeholder="Xbox or AXB 124AXY"
            className="input mt-1 font-normal"
          />
        </label>
        <label className="text-sm font-medium">
          Minimum value ($)
          <input name="minValue" value={filters.minValue} placeholder="100" {...rangeProps} />
        </label>
        <label className="text-sm font-medium">
          Maximum value ($)
          <input name="maxValue" value={filters.maxValue} placeholder="500" {...rangeProps} />
        </label>
        <button type="button" className="btn col-span-2 max-md:disabled:hidden md:col-span-1" onClick={onClear} disabled={!canClear}>
          Clear search
        </button>
      </div>
      {rangeError && (
        <p id="range-error" role="alert" className="mt-2 text-sm text-red-800">
          {rangeError}
        </p>
      )}
    </form>
  );
};

export default SearchBar;
