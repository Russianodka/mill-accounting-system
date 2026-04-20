import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

// كشف عنوان الخادم تلقائياً
const getApiUrl = () => {
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:8000/api';
  }
  // على الشبكة المحلية
  return `http://${hostname}:8000/api`;
};
const API_URL = 'https://kali-wild-watmill-accountingerfall-1251.fly.dev/api';
console.log('API URL:', API_URL); // للتأكد

function App() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [monthData, setMonthData] = useState([]);
  const [partners, setPartners] = useState([]);
  const [partnerExpenses, setPartnerExpenses] = useState([]);
  const [closedMonths, setClosedMonths] = useState([]);
  const [selectedClosedMonth, setSelectedClosedMonth] = useState(null);
  const [closedMonthDetails, setClosedMonthDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState('mill');
  const [quickAmounts, setQuickAmounts] = useState({});

  const users = {
    vodka: { password: 'vodka10', name: 'محمد', role: 'admin' },
    hatab: { password: '1234', name: 'حاطب', role: 'viewer' }
  };

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const monthNames = ['يناير', 'فبراير', 'مارس', 'إبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const weekDays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  const formatDate = (year, month, day) => {
    const date = new Date(year, month - 1, day);
    return `${weekDays[date.getDay()]} - ${day}/${month}/${year}`;
  };

  const fetchPartnersData = async () => {
    try {
      const res = await axios.get(`${API_URL}/partners`);
      setPartners(res.data);
    } catch (err) {
      console.error('Error fetching partners:', err);
    }
  };

  const fetchMonthData = async () => {
    try {
      const res = await axios.get(`${API_URL}/month-data/${currentYear}/${currentMonth}`);
      setMonthData(res.data);
    } catch (err) {
      console.error('Error fetching month data:', err);
    }
  };

  const fetchPartnerExpensesData = async () => {
    try {
      const res = await axios.get(`${API_URL}/partner-expenses/${currentYear}/${currentMonth}`);
      setPartnerExpenses(res.data);
    } catch (err) {
      console.error('Error fetching partner expenses:', err);
    }
  };

  const fetchClosedMonths = async () => {
    try {
      const res = await axios.get(`${API_URL}/closed-months`);
      setClosedMonths(res.data);
    } catch (err) {
      console.error('Error fetching closed months:', err);
    }
  };

  const fetchClosedMonthDetails = async (year, month) => {
    try {
      const monthRes = await axios.get(`${API_URL}/month-data/${year}/${month}`);
      const expensesRes = await axios.get(`${API_URL}/partner-expenses/${year}/${month}`);
      const closedMonthRes = await axios.get(`${API_URL}/closed-months`);
      const closed = closedMonthRes.data.find(c => c.year === year && c.month === month);
      
      const partnerTotals = {};
      partners.forEach(p => {
        partnerTotals[p.id] = expensesRes.data
          .filter(e => e.partner_id === p.id)
          .reduce((sum, e) => sum + (e.amount || 0), 0);
      });
      
      const partnerProfits = partners.map(p => ({
        name: p.name,
        percentage: p.percentage,
        profit: (closed?.profit || 0) * (p.percentage / 100)
      }));
      
      setClosedMonthDetails({
        year,
        month,
        totalRevenue: closed?.total_revenue || 0,
        totalExpense: closed?.total_expense || 0,
        profit: closed?.profit || 0,
        partnerProfits
      });
    } catch (err) {
      console.error('Error fetching closed month details:', err);
    }
  };

  const refreshAll = async () => {
    await fetchPartnersData();
    await fetchMonthData();
    await fetchPartnerExpensesData();
    await fetchClosedMonths();
  };

  useEffect(() => {
    if (user) {
      refreshAll();
    }
  }, [user]);

  useEffect(() => {
    if (selectedClosedMonth) {
      fetchClosedMonthDetails(selectedClosedMonth.year, selectedClosedMonth.month);
    }
  }, [selectedClosedMonth]);

  const updateDay = async (day, field, value) => {
    if (user.role !== 'admin') return;
    const dayData = monthData.find(d => d.day === day);
    if (dayData && dayData.is_closed) {
      setMessage('لا يمكن تعديل شهر مغلق');
      setTimeout(() => setMessage(''), 3000);
      return;
    }
    try {
      const revenue = field === 'revenue' ? value : (dayData?.revenue || 0);
      const expense = field === 'expense' ? value : (dayData?.expense || 0);
      const note = field === 'note' ? value : (dayData?.note || '');
      await axios.put(`${API_URL}/update-day/${currentYear}/${currentMonth}/${day}`, null, { params: { revenue, expense, note } });
      await refreshAll();
    } catch (err) {
      setMessage(err.response?.data?.detail || 'حدث خطأ');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const updatePartnerExpense = async (day, partnerId, amount, note) => {
    if (user.role !== 'admin') return;
    try {
      await axios.put(`${API_URL}/update-partner-expense/${currentYear}/${currentMonth}/${day}/${partnerId}`, null, { params: { amount: amount || 0, note: note || '' } });
      await refreshAll();
    } catch (err) {
      setMessage(err.response?.data?.detail || 'حدث خطأ');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const updatePartnerBalanceQuick = async (partnerId, amount) => {
    if (user.role !== 'admin') return;
    if (!amount || amount === 0) return;
    try {
      const amountNum = parseFloat(amount);
      const res = await axios.post(`${API_URL}/update-partner-balance/${partnerId}`, null, { params: { amount: amountNum } });
      setPartners(prev => prev.map(p => p.id === partnerId ? { ...p, balance: res.data.new_balance } : p));
      setMessage(`تم إضافة ${amountNum} ج.م`);
      setTimeout(() => setMessage(''), 3000);
      setQuickAmounts(prev => ({ ...prev, [partnerId]: '' }));
      await fetchMonthData();
      await fetchPartnerExpensesData();
    } catch (err) {
      setMessage(err.response?.data?.detail || 'حدث خطأ');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const closeMonth = async () => {
    if (!window.confirm('هل أنت متأكد من إغلاق الشهر؟ لن يمكن التعديل عليه بعد الإغلاق')) return;
    setLoading(true);
    try {
      await axios.post(`${API_URL}/close-month/${currentYear}/${currentMonth}`);
      setMessage('تم إغلاق الشهر بنجاح');
      await refreshAll();
    } catch (err) {
      setMessage(err.response?.data?.detail || 'حدث خطأ');
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const username = e.target.username.value;
    const password = e.target.password.value;
    if (users[username] && users[username].password === password) {
      setUser(users[username]);
      setError('');
    } else {
      setError('اسم المستخدم أو كلمة المرور غير صحيحة');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setPartners([]);
    setMonthData([]);
    setPartnerExpenses([]);
    setClosedMonths([]);
    setSelectedClosedMonth(null);
    setClosedMonthDetails(null);
  };

  const totalRevenues = monthData.reduce((sum, d) => sum + (d.revenue || 0), 0);
  const totalExpenses = monthData.reduce((sum, d) => sum + (d.expense || 0), 0);
  const monthlyProfit = totalRevenues - totalExpenses;

  const partnerTotals = {};
  partners.forEach(p => {
    partnerTotals[p.id] = partnerExpenses.filter(e => e.partner_id === p.id).reduce((sum, e) => sum + (e.amount || 0), 0);
  });

  const partnerProfits = partners.map(partner => ({ ...partner, profit: (monthlyProfit * partner.percentage) / 100 }));
  const partnerNewBalances = partners.map(partner => ({
    name: partner.name,
    oldBalance: partner.balance || 0,
    profit: (monthlyProfit * partner.percentage) / 100,
    expenses: partnerTotals[partner.id] || 0,
    newBalance: (partner.balance || 0) + ((monthlyProfit * partner.percentage) / 100) - (partnerTotals[partner.id] || 0)
  }));
  const isMonthClosed = monthData.length > 0 && monthData[0]?.is_closed;

  if (!user) {
    return (
      <div className="container">
        <div className="login-container">
          <div className="login-box">
            <h1>🏭 نظام محاسبة الطاحونة</h1>
            <h2>تسجيل الدخول</h2>
            {error && <div className="error-message">{error}</div>}
            <form onSubmit={handleLogin}>
              <input type="text" name="username" placeholder="اسم المستخدم" required />
              <input type="password" name="password" placeholder="كلمة المرور" required />
              <button type="submit">دخول</button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="balance-bar">
        {partners.map(partner => (
          <div key={partner.id} className="balance-card-item">
            <div className="balance-name">{partner.name}</div>
            <div className="balance-amount">{partner.balance?.toFixed(2)} ج.م</div>
            {user.role === 'admin' && (
              <div className="quick-add">
                <input type="number" placeholder="+ مبلغ" value={quickAmounts[partner.id] || ''} onChange={(e) => setQuickAmounts(prev => ({ ...prev, [partner.id]: e.target.value }))} className="quick-input" />
                <button onClick={() => updatePartnerBalanceQuick(partner.id, quickAmounts[partner.id])} className="quick-btn">💾 إضافة</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="dashboard-header">
        <div className="header-left">
          <h1>🏭 نظام محاسبة الطاحونة</h1>
          <h3>الشهر: {monthNames[currentMonth - 1]} {currentYear}</h3>
          {isMonthClosed && <span className="closed-badge">🔒 شهر مغلق</span>}
        </div>
        <div className="header-right">
          <div className="user-info">
            <span>مرحباً {user.name}</span>
            <span className={`role-badge ${user.role === 'admin' ? 'admin' : 'viewer'}`}>{user.role === 'admin' ? 'مدير (يمكنك التعديل)' : 'مشاهد (قراءة فقط)'}</span>
            <button onClick={handleLogout} className="logout-btn">تسجيل خروج</button>
          </div>
        </div>
      </div>

      {message && <div className="flash-message">{message}</div>}

      <div className="tabs">
        <button className={activeTab === 'mill' ? 'active' : ''} onClick={() => setActiveTab('mill')}>🏭 الطاحونة</button>
        <button className={activeTab === 'partners' ? 'active' : ''} onClick={() => setActiveTab('partners')}>👥 مصروفات الشركاء</button>
        <button className={activeTab === 'archive' ? 'active' : ''} onClick={() => setActiveTab('archive')}>📆 الأشهر المغلقة</button>
      </div>

      {activeTab === 'mill' && (
        <>
          {user.role === 'admin' && !isMonthClosed && (
            <div className="close-month-container">
              <button onClick={closeMonth} disabled={loading} className="close-month-btn">{loading ? 'جاري الإغلاق...' : '🔒 إغلاق الشهر'}</button>
            </div>
          )}
          <div className="month-table-container">
            <table className="month-table">
              <thead><tr><th>اليوم والتاريخ</th><th>الإيراد (ج.م)</th><th>المصروف (ج.م)</th><th>الملاحظات</th></tr></thead>
              <tbody>
                {monthData.map((day) => (
                  <tr key={day.day} className={day.is_closed ? 'closed-row' : ''}>
                    <td className="date-cell">{formatDate(currentYear, currentMonth, day.day)}</td>
                    <td className="amount-cell">{user.role === 'admin' && !day.is_closed ? (<input type="number" value={day.revenue || ''} onChange={(e) => updateDay(day.day, 'revenue', parseFloat(e.target.value) || 0)} placeholder="0" className="editable-input" />) : (<span>{(day.revenue || 0).toFixed(2)}</span>)}</td>
                    <td className="amount-cell">{user.role === 'admin' && !day.is_closed ? (<input type="number" value={day.expense || ''} onChange={(e) => updateDay(day.day, 'expense', parseFloat(e.target.value) || 0)} placeholder="0" className="editable-input" />) : (<span>{(day.expense || 0).toFixed(2)}</span>)}</td>
                    <td className="note-cell">{user.role === 'admin' && !day.is_closed ? (<input type="text" value={day.note || ''} onChange={(e) => updateDay(day.day, 'note', e.target.value)} placeholder="ملاحظات..." className="note-input" />) : (<span>{day.note || '-'}</span>)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr className="total-row"><td className="total-label">الإجمالي</td><td className="total-amount revenue-total">{totalRevenues.toFixed(2)} ج.م</td><td className="total-amount expense-total">{totalExpenses.toFixed(2)} ج.م</td><td></td></tr></tfoot>
            </table>
          </div>
          <div className="profit-section"><div className={`profit-box ${monthlyProfit >= 0 ? 'positive' : 'negative'}`}><h3>📊 الربح الشهري</h3><div className="profit-calculation"><span className="revenue">{totalRevenues.toFixed(2)}</span><span> - </span><span className="expense">{totalExpenses.toFixed(2)}</span><span> = </span><span className="result">{monthlyProfit.toFixed(2)} ج.م</span></div></div></div>
          <div className="distribution-section"><h3>👥 توزيع الأرباح على الشركاء</h3><div className="distribution-grid">{partnerProfits.map((partner, index) => (<div key={index} className="distribution-card"><span className="partner-name">{partner.name}</span><span className="partner-percentage">({partner.percentage.toFixed(2)}%)</span><span className={`partner-profit ${partner.profit >= 0 ? 'positive' : 'negative'}`}>{partner.profit.toFixed(2)} ج.م</span></div>))}</div></div>
        </>
      )}

      {activeTab === 'partners' && (
        <div className="partners-expenses-container">
          <div className="month-table-container">
            <table className="month-table">
              <thead>
                <tr>
                  <th>اليوم والتاريخ</th>
                  {partners.map(p => <th key={p.id} colSpan="2">مصروفات وملاحظات {p.name}</th>)}
                </tr>
                <tr>
                  <th></th>
                  {partners.map(p => <React.Fragment key={p.id}><th>المبلغ (ج.م)</th><th>الملاحظات</th></React.Fragment>)}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 30 }, (_, i) => i + 1).map(day => {
                  return (
                    <tr key={day}>
                      <td className="date-cell">{formatDate(currentYear, currentMonth, day)}</td>
                      {partners.map(p => {
                        const exp = partnerExpenses.find(e => e.day === day && e.partner_id === p.id);
                        return (
                          <React.Fragment key={p.id}>
                            <td className="amount-cell">{user.role === 'admin' && !isMonthClosed ? (<input type="number" value={exp?.amount || ''} onChange={(e) => updatePartnerExpense(day, p.id, parseFloat(e.target.value) || 0, exp?.note || '')} placeholder="0" className="editable-input" />) : (<span>{(exp?.amount || 0).toFixed(2)}</span>)}</td>
                            <td className="note-cell">{user.role === 'admin' && !isMonthClosed ? (<input type="text" value={exp?.note || ''} onChange={(e) => updatePartnerExpense(day, p.id, exp?.amount || 0, e.target.value)} placeholder="ملاحظات..." className="note-input" />) : (<span>{exp?.note || '-'}</span>)}</td>
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="total-row">
                  <td className="total-label">الإجمالي</td>
                  {partners.map(p => <React.Fragment key={p.id}><td className="total-amount expense-total">{(partnerTotals[p.id] || 0).toFixed(2)} ج.م</td><td className="total-amount"></td></React.Fragment>)}
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="balance-calculation-section"><h3>💰 حساب الرصيد الجاري للشركاء</h3><div className="balance-grid">{partnerNewBalances.map((partner, index) => (<div key={index} className="balance-card"><h4>{partner.name}</h4><div className="balance-details"><div className="balance-line"><span>الرصيد السابق:</span><span>{partner.oldBalance.toFixed(2)} ج.م</span></div><div className="balance-line"><span>+ ربح الشهر:</span><span className="positive">{partner.profit.toFixed(2)} ج.م</span></div><div className="balance-line"><span>- إجمالي المصروفات:</span><span className="negative">{partner.expenses.toFixed(2)} ج.م</span></div><div className="balance-line total"><span>الرصيد الجديد:</span><span className={partner.newBalance >= 0 ? 'positive' : 'negative'}>{partner.newBalance.toFixed(2)} ج.م</span></div></div></div>))}</div></div>
        </div>
      )}

      {activeTab === 'archive' && (
        <div className="archive-container">
          <div className="archive-sidebar">
            <h3>📆 الأشهر المغلقة</h3>
            <div className="months-list">
              {closedMonths.length === 0 ? (<p>لا توجد أشهر مغلقة حتى الآن</p>) : (closedMonths.map(cm => (<button key={`${cm.year}-${cm.month}`} className={`month-btn ${selectedClosedMonth?.year === cm.year && selectedClosedMonth?.month === cm.month ? 'active' : ''}`} onClick={() => setSelectedClosedMonth({ year: cm.year, month: cm.month })}>{monthNames[cm.month - 1]} {cm.year}<span className="month-profit">{cm.profit.toFixed(2)} ج.م</span></button>)))}
            </div>
          </div>
          <div className="archive-content">
            {!selectedClosedMonth ? (<div className="archive-placeholder"><h3>📋 اختر شهراً من القائمة لعرض البيانات</h3></div>) : closedMonthDetails ? (<><h2>{monthNames[selectedClosedMonth.month - 1]} {selectedClosedMonth.year}</h2><div className="summary-cards"><div className="card"><h3>إجمالي الإيرادات</h3><p className="amount">{closedMonthDetails.totalRevenue.toFixed(2)} ج.م</p></div><div className="card"><h3>إجمالي المصروفات</h3><p className="amount">{closedMonthDetails.totalExpense.toFixed(2)} ج.م</p></div><div className="card profit"><h3>صافي الربح</h3><p className="amount">{closedMonthDetails.profit.toFixed(2)} ج.م</p></div></div><div className="distribution-section"><h3>👥 توزيع الأرباح على الشركاء</h3><div className="distribution-grid">{closedMonthDetails.partnerProfits.map((partner, idx) => (<div key={idx} className="distribution-card"><span className="partner-name">{partner.name}</span><span className="partner-percentage">({partner.percentage.toFixed(2)}%)</span><span className={`partner-profit ${partner.profit >= 0 ? 'positive' : 'negative'}`}>{partner.profit.toFixed(2)} ج.م</span></div>))}</div></div></>) : (<div className="archive-placeholder"><h3>جاري التحميل...</h3></div>)}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
