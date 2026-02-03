export function exportToCSV(rows: any[], filename: string) {
  if (rows.length === 0) return

  const headers = Object.keys(rows[0])
  const csvRows = [headers.join(',')]

  rows.forEach(row => {
    const values = headers.map(header => {
      const val = row[header] || ''
      return `"${val.toString().replace(/"/g, '""')}"`
    })
    csvRows.push(values.join(','))
  })

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
