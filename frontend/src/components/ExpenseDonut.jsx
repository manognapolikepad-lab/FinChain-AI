import { memo, useMemo } from 'react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const colors = ['#0E4B41', '#B8912F', '#A8432B', '#46847B', '#765E76'];

function ExpenseDonut({ categories = {} }) {
  const data = useMemo(() => Object.entries(categories)
    .filter(([, value]) => Number(value) > 0)
    .map(([name, value], index) => ({ name, value: Number(value), color: colors[index % colors.length] })), [categories]);
  const chartData = data.length ? data : [{ name: 'No expenses', value: 1, color: '#DAD2BE' }];
  return (
    <section className="rounded-[10px] border border-base-border bg-base-panel p-5 shadow-card">
      <h2 className="font-serif text-xl font-semibold text-[#132420]">Expense split</h2>
      <p className="mt-1 text-sm text-[#7A7F72]">Current statement</p>
      <div className="mt-3 h-64">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={256}>
          <PieChart>
            <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} isAnimationActive={false}>
              {chartData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
            </Pie>
            <Tooltip formatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default memo(ExpenseDonut);
