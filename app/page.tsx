"use client";
import { SignInButton, SignOutButton, useUser } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import toast from "react-hot-toast";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";

export default function Home() {
  const { user, isLoaded, isSignedIn } = useUser();
  const { theme, setTheme } = useTheme();
  
  // แยก State สำหรับเก็บข้อมูล 3 กราฟ
  const [marketData, setMarketData] = useState<any[]>([]);
  const [gainers, setGainers] = useState<any[]>([]);
  const [losers, setLosers] = useState<any[]>([]);
  
  const [prevPrices, setPrevPrices] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchCrypto = async () => {
    setLoading(true);
    try {
      // 💡 เปลี่ยนจากดึง 5 เป็นดึง 50 เหรียญ เพื่อให้มีข้อมูลพอมาจัดอันดับตัวที่บวกและลบเยอะสุด
      const response = await fetch(
        "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false"
      );

      if (!response.ok) throw new Error("API Limit reached");

      const data = await response.json();
      
      // 1. คัด 5 อันดับแรกตาม Market Cap (สำหรับกราฟแรก)
      const top5MarketCap = data.slice(0, 5).map((coin: any) => ({
        symbol: coin.symbol.toUpperCase(),
        price: coin.current_price,
      }));

      // 2. จัดอันดับ Top 5 พุ่งแรงสุด (Gainers)
      const top5Gainers = [...data]
        .sort((a, b) => (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0))
        .slice(0, 5)
        .map((coin: any) => ({
          symbol: coin.symbol.toUpperCase(),
          changePercent: coin.price_change_percentage_24h || 0,
        }));

      // 3. จัดอันดับ Top 5 ร่วงหนักสุด (Losers)
      const top5Losers = [...data]
        .sort((a, b) => (a.price_change_percentage_24h || 0) - (b.price_change_percentage_24h || 0))
        .slice(0, 5)
        .map((coin: any) => ({
          symbol: coin.symbol.toUpperCase(),
          changePercent: coin.price_change_percentage_24h || 0,
        }));

      // --- ระบบแจ้งเตือน (เช็กเฉพาะ 5 เหรียญหลักเพื่อไม่ให้ Noti เด้งเยอะเกินไป) ---
      const newPrices: Record<string, number> = {};
      let isAnyPriceChanged = false;
      
      top5MarketCap.forEach((coin: any) => {
        newPrices[coin.symbol] = coin.price;
        const oldPrice = prevPrices[coin.symbol];
        
        if (oldPrice && oldPrice !== coin.price) {
          isAnyPriceChanged = true;
          const diff = coin.price - oldPrice;
          const isUp = diff > 0;
          
          toast(
            `${isUp ? "📈" : "📉"} ${coin.symbol}: ${isUp ? "ราคาขยับขึ้น" : "ราคาปรับลง"} \n($${coin.price.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})})`,
            {
              duration: 4000,
              position: 'top-right',
              style: {
                border: isUp ? '2px solid #10b981' : '2px solid #ef4444',
                padding: '16px',
                background: theme === 'dark' ? '#1e293b' : '#fff',
                color: theme === 'dark' ? '#fff' : '#000',
                fontWeight: 'bold'
              },
            }
          );
        }
      });

      if (!isAnyPriceChanged && Object.keys(prevPrices).length > 0) {
        toast("ราคายังไม่มีการเปลี่ยนแปลงจากรอบที่แล้ว", { icon: '📊', position: 'top-right' });
      }

      // บันทึกข้อมูลลง State
      setPrevPrices(newPrices);
      setMarketData(top5MarketCap);
      setGainers(top5Gainers);
      setLosers(top5Losers);
      
      toast.success("อัปเดตข้อมูลตลาดล่าสุดเรียบร้อย!", { position: 'bottom-right' });
    } catch (error) {
      console.error("Fetch Error:", error);
      toast.error("ดึงข้อมูลล้มเหลว (เน็ตหลุด หรือ API Limit) กรุณาลองใหม่", { position: 'bottom-right' });
    }
    setLoading(false);
  };

  if (!mounted || !isLoaded) return null;

  return (
    <main className="min-h-screen p-6 max-w-5xl mx-auto bg-slate-50 dark:bg-gray-950 text-slate-900 dark:text-slate-100 transition-colors duration-500">
      
      {/* HEADER */}
      <div className="flex justify-between items-center mb-10 bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-gray-800">
        <div>
          <h1 className="text-2xl font-black bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
            CryptoDash Terminal
          </h1>
          <p className="text-xs text-slate-400 font-medium tracking-widest uppercase">Real-time Market Monitor</p>
        </div>
        <button 
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="w-12 h-12 flex items-center justify-center bg-slate-100 dark:bg-gray-800 rounded-2xl hover:scale-110 transition-all"
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
      </div>
      
      {!isSignedIn ? (
        <div className="text-center py-24 bg-white dark:bg-gray-900 rounded-[40px] shadow-xl border border-slate-100 dark:border-gray-800">
          <div className="mb-6 text-6xl">🔒</div>
          <h2 className="text-2xl font-bold mb-2">Access Restricted</h2>
          <p className="text-slate-500 mb-10">กรุณาเข้าสู่ระบบผ่าน Clerk เพื่อใช้งาน Dashboard</p>
          <div className="bg-blue-600 hover:bg-blue-700 text-white px-12 py-4 rounded-2xl font-black shadow-lg shadow-blue-500/40 cursor-pointer transition-all active:scale-95 inline-block">
            <SignInButton mode="modal">Sign In to Dashboard</SignInButton>
          </div>
        </div>
      ) : (
        <div className="space-y-6 pb-20">
          
          {/* USER INFO & FETCH BUTTON */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 flex justify-between items-center p-6 bg-blue-600 rounded-3xl text-white shadow-lg shadow-blue-500/30">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center text-xl">👤</div>
                <div>
                  <p className="text-xs text-blue-100 opacity-80">Logged in as</p>
                  <p className="font-bold truncate max-w-[200px]">{user?.primaryEmailAddress?.emailAddress}</p>
                </div>
              </div>
              <div className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-xl cursor-pointer font-bold text-xs shadow-md transition-all">
                <SignOutButton />
              </div>
            </div>

            <button 
              onClick={fetchCrypto} 
              disabled={loading}
              className="flex-1 bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 py-6 rounded-3xl font-black shadow-md border-2 border-transparent hover:border-blue-500 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
            >
              {loading ? <span className="animate-spin text-xl">⏳</span> : <span className="text-xl">⚡</span>}
              {loading ? "กำลังดึงข้อมูลตลาดโลก..." : "อัปเดตราคาล่าสุด (Real-time)"}
            </button>
          </div>

          {/* 📊 กราฟที่ 1: Market Overview (ราคาปัจจุบัน) */}
          {marketData.length > 0 && (
            <div className="p-8 bg-white dark:bg-gray-900 rounded-[40px] shadow-2xl border border-slate-100 dark:border-gray-800">
              <div className="mb-8">
                <h2 className="text-2xl font-black">Top 5 by Market Cap</h2>
                <p className="text-sm text-slate-500 italic">Current Price (USD)</p>
              </div>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={marketData}>
                    <CartesianGrid strokeDasharray="8 8" vertical={false} stroke={theme === 'dark' ? '#1e293b' : '#f1f5f9'} />
                    <XAxis dataKey="symbol" axisLine={false} tickLine={false} tick={{ fill: theme === 'dark' ? '#64748b' : '#94a3b8', fontSize: 12, fontWeight: 700 }} dy={10} />
                    <YAxis hide />
                    <Tooltip 
                      cursor={{ fill: theme === 'dark' ? '#1e293b' : '#f8fafc' }}
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ fontWeight: 800 }}
                      formatter={(value: any) => [`$${value.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, "Price"]}
                    />
                    <Bar dataKey="price" fill="#3b82f6" radius={[12, 12, 0, 0]} barSize={50} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* 📉 กราฟที่ 2 & 3: แบ่งครึ่งซ้ายขวา (Gainers & Losers) */}
          {gainers.length > 0 && losers.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-5 duration-500">
              
              {/* ซ้าย: Top 5 Gainers */}
              <div className="p-8 bg-white dark:bg-gray-900 rounded-[40px] shadow-2xl border border-slate-100 dark:border-gray-800">
                <div className="mb-8 flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-black text-emerald-500">🚀 Top 5 Gainers</h2>
                    <p className="text-sm text-slate-500 italic">24h Increase (%)</p>
                  </div>
                </div>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={gainers}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#1e293b' : '#f1f5f9'} />
                      <XAxis dataKey="symbol" axisLine={false} tickLine={false} tick={{ fill: theme === 'dark' ? '#64748b' : '#94a3b8', fontSize: 11, fontWeight: 700 }} dy={10} />
                      <YAxis hide />
                      <Tooltip 
                        cursor={{ fill: 'transparent' }}
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: any) => [<span className="text-emerald-500 font-bold">+{value.toFixed(2)}%</span>, "Gain"]}
                      />
                      <Bar dataKey="changePercent" fill="#10b981" radius={[8, 8, 8, 8]} barSize={35} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* ขวา: Top 5 Losers */}
              <div className="p-8 bg-white dark:bg-gray-900 rounded-[40px] shadow-2xl border border-slate-100 dark:border-gray-800">
                <div className="mb-8 flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-black text-rose-500">🩸 Top 5 Losers</h2>
                    <p className="text-sm text-slate-500 italic">24h Decrease (%)</p>
                  </div>
                </div>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={losers}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#1e293b' : '#f1f5f9'} />
                      <XAxis dataKey="symbol" axisLine={false} tickLine={false} tick={{ fill: theme === 'dark' ? '#64748b' : '#94a3b8', fontSize: 11, fontWeight: 700 }} dy={10} />
                      <YAxis hide />
                      <Tooltip 
                        cursor={{ fill: 'transparent' }}
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: any) => [<span className="text-rose-500 font-bold">{value.toFixed(2)}%</span>, "Loss"]}
                      />
                      {/* แท่งสีแดง */}
                      <Bar dataKey="changePercent" fill="#ef4444" radius={[8, 8, 8, 8]} barSize={35} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>
          )}

        </div>
      )}
    </main>
  );
}