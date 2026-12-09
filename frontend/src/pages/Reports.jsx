import { useState, useEffect } from 'react'
import { api, getServerToday } from '../lib/api'

function formatMoney(amount) {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
  }).format(amount || 0)
}

function localDateStr(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function Reports() {
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [serverToday, setServerToday] = useState('')

  useEffect(() => {
    getServerToday().then(today => {
      setServerToday(today)
      const [y, m] = today.split('-').map(Number)
      setDateFrom(`${y}-${String(m).padStart(2,'0')}-01`)
      setDateTo(today)
    })
  }, [])
  const [selectedCategory, setSelectedCategory] = useState(null)

  const setRange = (type) => {
    const now = new Date()
    const y = now.getFullYear()
    const m = now.getMonth()
    if (type === 'thisMonth') {
      setDateFrom(localDateStr(new Date(y, m, 1)))
      setDateTo(localDateStr(now))
    } else if (type === 'lastMonth') {
      setDateFrom(localDateStr(new Date(y, m - 1, 1)))
      setDateTo(localDateStr(new Date(y, m, 0)))
    } else if (type === 'last30') {
      const from = new Date(now)
      from.setDate(from.getDate() - 29)
      setDateFrom(localDateStr(from))
      setDateTo(localDateStr(now))
    } else if (type === 'ytd') {
      setDateFrom(localDateStr(new Date(y, 0, 1)))
      setDateTo(localDateStr(now))
    }
  }

  useEffect(() => {
    Promise.all([
      api.getTransactions({ limit: 1000 }),
      api.getCategories(),
    ]).then(([txs, cats]) => {
      setTransactions(txs)
      setCategories(cats)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center text-surface-400 py-12">Loading...</div>

  const filtered = transactions.filter(tx => tx.date >= dateFrom && tx.date <= dateTo)

  const byCategory = {}
  filtered.forEach(tx => {
    const key = tx.category_name || 'Uncategorized'
    if (!byCategory[key]) byCategory[key] = { income: 0, expense: 0 }
    if (tx.type === 'income') byCategory[key].income += tx.amount
    else byCategory[key].expense += tx.amount
  })

  const rows = Object.entries(byCategory)
    .map(([name, vals]) => ({ name, ...vals, net: vals.income - vals.expense }))
    .sort((a, b) => Math.abs(b.net) - Math.abs(a.net))

  const totals = rows.reduce((acc, r) => ({
    income: acc.income + r.income,
    expense: acc.expense + r.expense,
  }), { income: 0, expense: 0 })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Reports</h2>
        <p className="text-surface-400 text-sm mt-0.5">Income vs expense by category</p>
      </div>

      <div className="flex flex-wrap gap-2 items-end">
        <div>
          <label className="label">From</label>
          <input className="input" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input className="input" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
        <div className="flex gap-1 ml-2">
          {[
            ['thisMonth', 'This month'],
            ['lastMonth', 'Last month'],
            ['last30', 'Last 30 days'],
            ['ytd', 'Year to date'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className="btn-secondary text-xs px-2.5 py-1.5"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-surface-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-surface-800 bg-surface-900/50 text-left text-surface-400">
              <th className="px-3 py-2 font-medium">Category</th>
              <th className="px-3 py-2 font-medium text-right">Income</th>
              <th className="px-3 py-2 font-medium text-right">Expense</th>
              <th className="px-3 py-2 font-medium text-right">Net</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={4} className="px-3 py-8 text-center text-surface-500">No transactions in this range</td></tr>
            ) : (
              rows.map(r => (
                <tr
                  key={r.name}
                  onClick={() => setSelectedCategory(selectedCategory === r.name ? null : r.name)}
                  className={`border-b border-surface-800/50 cursor-pointer hover:bg-surface-900/30 ${
                    selectedCategory === r.name ? 'bg-surface-900/40' : ''
                  }`}
                >
                  <td className="px-3 py-2 font-medium">{r.name}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-emerald-400">{r.income ? formatMoney(r.income) : ''}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.expense ? formatMoney(r.expense) : ''}</td>
                  <td className={`px-3 py-2 text-right tabular-nums font-medium ${r.net >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {formatMoney(r.net)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t border-surface-700 font-medium">
                <td className="px-3 py-2">Total</td>
                <td className="px-3 py-2 text-right tabular-nums text-emerald-400">{formatMoney(totals.income)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatMoney(totals.expense)}</td>
                <td className={`px-3 py-2 text-right tabular-nums ${totals.income - totals.expense >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {formatMoney(totals.income - totals.expense)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {selectedCategory && (
        <div className="space-y-2">
          <h3 className="font-medium text-surface-200">{selectedCategory}</h3>
          <div className="overflow-x-auto rounded-xl border border-surface-800">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-800 bg-surface-900/50 text-left text-surface-400">
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Payee/Description</th>
                  <th className="px-3 py-2 font-medium">Account</th>
                  <th className="px-3 py-2 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filtered
                  .filter(tx => (tx.category_name || 'Uncategorized') === selectedCategory)
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map(tx => (
                    <tr key={tx.id} className="border-b border-surface-800/50">
                      <td className="px-3 py-2 whitespace-nowrap">{tx.date}</td>
                      <td className="px-3 py-2">{tx.payee || tx.description || ''}</td>
                      <td className="px-3 py-2 text-surface-400">{tx.account_name}</td>
                      <td className={`px-3 py-2 text-right tabular-nums ${tx.type === 'income' ? 'text-emerald-400' : ''}`}>
                        {formatMoney(tx.amount)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
