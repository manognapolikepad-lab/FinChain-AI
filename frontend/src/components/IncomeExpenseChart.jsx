import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const data = [
  { month: 'Mar', income: 68000, expense: 38000 },
  { month: 'Apr', income: 72000, expense: 41000 },
  { month: 'May', income: 65000, expense: 36000 },
  { month: 'Jun', income: 78000, expense: 48250 },
];

export default function IncomeExpenseChart() {
  return (
    <section className="rounded-[10px] border border-base-border bg-base-panel p-5 shadow-card">
      <h2 className="font-serif text-xl font-semibold text-[#132420]">Income vs expense</h2>
      <p className="mt-1 text-sm text-[#7A7F72]">Last four months</p>
      <div className="mt-5 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={6}>
            <CartesianGrid vertical={false} stroke="#DAD2BE" />
            <XAxis dataKey="month" stroke="#7A7F72" tickLine={false} axisLine={false} />
            <YAxis hide />
            <Tooltip formatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`} />
            <Bar dataKey="income" name="Income" fill="#0E4B41" radius={[5, 5, 0, 0]} />
            <Bar dataKey="expense" name="Expense" fill="#A8432B" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
