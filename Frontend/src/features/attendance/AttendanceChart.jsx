import { ResponsiveContainer, BarChart, Bar, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'

export default function AttendanceChart({ data = [] }) {
  return <div className="attendance-chart"><ResponsiveContainer width="100%" height={280}><BarChart data={data}>
    <CartesianGrid vertical={false} stroke="var(--line-light)" /><XAxis dataKey="day" tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="count" fill="var(--primary)" radius={[6, 6, 0, 0]} />
  </BarChart></ResponsiveContainer></div>
}
