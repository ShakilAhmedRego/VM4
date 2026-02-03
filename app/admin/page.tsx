'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabase } from '@/lib/supabase'
import { Shield, Upload, Users, Database, LogOut, Coins } from 'lucide-react'

export default function AdminPage() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [leads, setLeads] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [msgType, setMsgType] = useState('success')
  const [grantUserId, setGrantUserId] = useState('')
  const [grantAmount, setGrantAmount] = useState('')

  useEffect(() => {
    checkAdmin()
  }, [])

  const checkAdmin = async () => {
    const supabase = getSupabase()
    const { data: sessionData } = await supabase.auth.getSession()

    if (!sessionData?.session) {
      router.push('/login')
      return
    }

    const userId = sessionData.session.user.id
    const { data: profileData } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', userId)
      .single()

    if (!profileData || profileData.role !== 'admin') {
      router.push('/dashboard')
      return
    }

    await fetchData()
    setLoading(false)
  }

  const fetchData = async () => {
    const supabase = getSupabase()

    const { data: leadsData } = await supabase
      .from('leads')
      .select('*')
      .order('created_date', { ascending: false })

    if (leadsData) setLeads(leadsData)

    const { data: usersData } = await supabase
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false })

    if (usersData) setUsers(usersData)
  }

  const showMsg = (text: string, type: string) => {
    setMsg(text)
    setMsgType(type)
    setTimeout(() => setMsg(''), 4000)
  }

  const handleCSV = (e: any) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (event: any) => {
      try {
        const text = event.target.result
        const lines = text.split('\n')

        if (lines.length < 2) {
          showMsg('CSV needs header and data rows', 'error')
          return
        }

        const headers = lines[0].split(',').map((h: string) => 
          h.trim().replace(/"/g, '').toLowerCase()
        )

        const getCol = (row: string[], name: string) => {
          const idx = headers.indexOf(name)
          return idx === -1 ? '' : (row[idx] || '').trim().replace(/"/g, '')
        }

        const newLeads: any[] = []
        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue
          const cols = lines[i].split(',')
          newLeads.push({
            lead_id: `LEAD-${Date.now()}-${i}`,
            company_name: getCol(cols, 'company_name') || getCol(cols, 'company') || 'Unknown',
            contact_name: getCol(cols, 'contact_name') || getCol(cols, 'contact') || '',
            email: getCol(cols, 'email') || '',
            phone: getCol(cols, 'phone') || '',
            industry: getCol(cols, 'industry') || '',
            location: getCol(cols, 'location') || '',
            company_size: getCol(cols, 'company_size') || '',
            revenue_range: getCol(cols, 'revenue_range') || '',
            capital_need: getCol(cols, 'capital_need') || '',
            status: 'available'
          })
        }

        if (newLeads.length === 0) {
          showMsg('No valid rows found', 'error')
          return
        }

        const supabase = getSupabase()
        const { error } = await supabase.from('leads').insert(newLeads)

        if (error) {
          showMsg('Insert error: ' + error.message, 'error')
          return
        }

        await fetchData()
        showMsg(`Imported ${newLeads.length} leads!`, 'success')
      } catch (err) {
        showMsg('CSV parse error', 'error')
      }
    }

    reader.readAsText(file)
    e.target.value = ''
  }

  const handleGrant = async () => {
    if (!grantUserId || !grantAmount) return

    const amount = parseInt(grantAmount)
    if (isNaN(amount) || amount <= 0) {
      showMsg('Enter valid number', 'error')
      return
    }

    const supabase = getSupabase()
    const user = users.find(u => u.id === grantUserId)
    const newCredits = (user?.credits || 0) + amount

    await supabase
      .from('user_profiles')
      .update({ credits: newCredits })
      .eq('id', grantUserId)

    await supabase.from('credit_transactions').insert({
      user_id: grantUserId,
      amount: amount,
      type: 'grant',
      description: `Admin granted ${amount} credits`
    })

    setGrantUserId('')
    setGrantAmount('')
    await fetchData()
    showMsg(`Granted ${amount} credits!`, 'success')
  }

  const handleLogout = async () => {
    const supabase = getSupabase()
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  const clientUsers = users.filter(u => u.role === 'client')
  const totalCredits = users.reduce((sum, u) => sum + (u.credits || 0), 0)

  return (
    <div className="min-h-screen bg-gray-50">
      {msg && (
        <div className="fixed top-4 right-4 z-50">
          <div className={`${msgType === 'success' ? 'bg-green-500' : 'bg-red-500'} text-white px-5 py-3 rounded-xl shadow-lg`}>
            {msg}
          </div>
        </div>
      )}

      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white">
        <div className="max-w-7xl mx-auto px-4 py-5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <Shield className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Admin Panel</h1>
              <p className="text-purple-200 text-sm">VerifiedMeasure Management</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-xl"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl shadow-sm border p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Leads</p>
                <p className="text-3xl font-bold text-gray-900">{leads.length}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <Database className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Active Clients</p>
                <p className="text-3xl font-bold text-gray-900">{clientUsers.length}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Credits</p>
                <p className="text-3xl font-bold text-gray-900">{totalCredits}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                <Coins className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-gray-900">Leads</h2>
            <div>
              <input
                type="file"
                ref={fileRef}
                onChange={handleCSV}
                accept=".csv"
                className="hidden"
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="bg-green-600 text-white px-5 py-2 rounded-xl font-semibold flex items-center gap-2 hover:bg-green-700"
              >
                <Upload className="w-4 h-4" />
                Upload CSV
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Company</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Contact</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Industry</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Location</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Capital Need</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {leads.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                      No leads yet. Upload CSV to add leads.
                    </td>
                  </tr>
                )}
                {leads.slice(0, 20).map(lead => (
                  <tr key={lead.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2">
                      <div className="font-medium">{lead.company_name}</div>
                      <div className="text-xs text-gray-500">{lead.email}</div>
                    </td>
                    <td className="px-4 py-2">{lead.contact_name}</td>
                    <td className="px-4 py-2">
                      <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-lg text-xs">
                        {lead.industry}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-600">{lead.location}</td>
                    <td className="px-4 py-2 font-semibold text-green-700">{lead.capital_need}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Users & Credits</h2>

          <div className="bg-gray-50 rounded-xl p-4 mb-4 flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Select User</label>
              <select
                value={grantUserId}
                onChange={(e) => setGrantUserId(e.target.value)}
                className="px-3 py-2 border rounded-xl text-sm min-w-48 outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">-- Pick a user --</option>
                {clientUsers.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Credits to Grant</label>
              <input
                type="number"
                value={grantAmount}
                onChange={(e) => setGrantAmount(e.target.value)}
                placeholder="100"
                className="px-3 py-2 border rounded-xl text-sm w-28 outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <button
              onClick={handleGrant}
              disabled={!grantUserId || !grantAmount}
              className={`${grantUserId && grantAmount ? 'bg-purple-600 hover:bg-purple-700' : 'bg-gray-300 cursor-not-allowed'} text-white px-5 py-2 rounded-xl font-semibold`}
            >
              Grant Credits
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Name</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Email</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Company</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Credits</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-gray-500">No users yet</td>
                  </tr>
                )}
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium">{u.name}</td>
                    <td className="px-4 py-2 text-gray-600">{u.email}</td>
                    <td className="px-4 py-2 text-gray-600">{u.company}</td>
                    <td className="px-4 py-2">
                      <span className="font-bold text-blue-600">{u.credits}</span>
                    </td>
                    <td className="px-4 py-2">
                      <span className={`${u.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-700'} px-2 py-0.5 rounded-lg text-xs font-semibold`}>
                        {u.role}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
