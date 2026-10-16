import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Certificate } from "@/lib/certificates";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function MonthlyChart({ data }: { data: Certificate[] }) {
  const year = 2026;
  const rows = MONTHS.map((m, i) => {
    const inMonth = data.filter((c) => {
      const d = new Date(c.issuedAt);
      return d.getFullYear() === year && d.getMonth() === i;
    });
    return {
      bulan: m,
      Valid: inMonth.filter((c) => c.status === "Valid").length,
      Pending: inMonth.filter((c) => c.status === "Pending").length,
      Rejected: inMonth.filter((c) => c.status === "Rejected").length,
    };
  });
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ left: -20, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="bulan" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
          <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", background: "var(--card)" }} />
          <Bar dataKey="Valid" stackId="a" fill="var(--success)" />
          <Bar dataKey="Pending" stackId="a" fill="var(--warning)" />
          <Bar dataKey="Rejected" stackId="a" fill="var(--destructive)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
