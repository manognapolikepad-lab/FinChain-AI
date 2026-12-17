import { memo, useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

function IncomeExpenseChart({ income = 0, expense = 0 }) {
  const data = useMemo(
    () => [{ month: 'Current', income: Number(income) || 0, expense: Number(expense) || 0 }],
    [expense, income]
  );
  return (
    <section className="rounded-[10px] border border-base-border bg-base-panel p-5 shadow-card">
      <h2 className="font-serif text-xl font-semibold text-[#132420]">Income vs expense</h2>
      <p className="mt-1 text-sm text-[#7A7F72]">Current statement totals</p>
      <div className="mt-5 h-64">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={256}>
          <BarChart data={data} barGap={6}>
            <CartesianGrid vertical={false} stroke="#DAD2BE" />
            <XAxis dataKey="month" stroke="#7A7F72" tickLine={false} axisLine={false} />
            <YAxis hide />
            <Tooltip formatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`} />
            <Bar dataKey="income" name="Income" fill="#000000" radius={[5, 5, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="expense" name="Expense" fill="#A8432B" radius={[5, 5, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default memo(IncomeExpenseChart);
