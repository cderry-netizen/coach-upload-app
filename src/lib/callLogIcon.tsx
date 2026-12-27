export function CallLogIcon({ size }: { size: number }) {
  const mark = Math.round(size * 0.42);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#1f4d3a",
        color: "#f4efe6",
        fontSize: mark,
        fontWeight: 700,
        letterSpacing: "-0.04em",
      }}
    >
      CL
    </div>
  );
}
