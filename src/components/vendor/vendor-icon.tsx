type VendorIconName =
  "edit" | "discover" | "search" | "info" | "empty" | "alert" | "check";

const paths: Record<VendorIconName, React.ReactNode> = {
  edit: (
    <>
      <path d="M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7" />
      <path d="m10 14 1-4 8-8 3 3-8 8-4 1Z" />
    </>
  ),
  discover: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="m14.5 14.5 6 6M8 10h4m-2-2v4" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8h.01" />
    </>
  ),
  empty: (
    <>
      <path d="M3 9h18l-2-5H5L3 9Zm2 2v9h14v-9M9 20v-6h6v6" />
      <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
    </>
  ),
  alert: (
    <>
      <path d="m12 3 10 18H2L12 3Z" />
      <path d="M12 9v5m0 3h.01" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
};

export function VendorIcon({
  name,
  className = "size-5",
}: {
  name: VendorIconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
