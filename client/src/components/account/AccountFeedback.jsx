const AccountFeedback = ({ error, notice }) => (
  <>
    {error && (
      <p role="alert" className="rounded-md border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-sm text-red-300">
        {error}
      </p>
    )}
    {notice && (
      <p role="status" className="rounded-md border border-green-500/25 bg-green-500/10 px-3 py-2.5 text-sm text-green-300">
        {notice}
      </p>
    )}
  </>
);

export default AccountFeedback;
