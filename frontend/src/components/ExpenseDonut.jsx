import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const data = [
  { name: 'Essentials', value: 22000, color: '#0E4B41' },
  { name: 'Lifestyle', value: 14250, color: '#B8912F' },
  { name: 'Transport', value: 7000, color: '#A8432B' },
  { name: 'Other', value: 5000, color: '#46847B' },
];

export default function ExpenseDonut() {
  return (
    <section className="rounded-[10px] border border-base-border bg-base-panel p-5 shadow-card">
      <h2 className="font-serif text-xl font-semibold text-[#132420]">Expense split</h2>
      <p className="mt-1 text-sm text-[#7A7F72]">This month</p>
      <div className="mt-3 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3}>
              {data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
            </Pie>
            <Tooltip formatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
