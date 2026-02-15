import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SECRET_KEY = "dashboard_secret";

function getHeaders(): HeadersInit {
  const secret = sessionStorage.getItem(SECRET_KEY);
  return {
    "Content-Type": "application/json",
    ...(secret ? { "X-Admin-Secret": secret } : {}),
  };
}

interface Stats {
  sessions: number;
  devices: number;
  ts: number;
}

interface ConnectionSummary {
  sessionKey: string;
  role: string;
  deviceId: string;
  capabilities: string[];
  connectedAt: number;
}

interface DeviceSummary {
  deviceId: string;
  createdAt?: number;
}

export default function App() {
  const [secret, setSecret] = useState("");
  const [inputSecret, setInputSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [sessions, setSessions] = useState<ConnectionSummary[]>([]);
  const [devices, setDevices] = useState<DeviceSummary[]>([]);

  const loadSecret = useCallback(() => {
    const s = sessionStorage.getItem(SECRET_KEY);
    if (s) setSecret(s);
  }, []);

  useEffect(() => {
    loadSecret();
  }, [loadSecret]);

  const fetchDashboard = useCallback(async () => {
    const h = getHeaders();
    const [statsRes, sessionsRes, devicesRes] = await Promise.all([
      fetch("/api/dashboard/stats", { headers: h }),
      fetch("/api/dashboard/sessions", { headers: h }),
      fetch("/api/dashboard/devices", { headers: h }),
    ]);
    if (statsRes.status === 401 || sessionsRes.status === 401 || devicesRes.status === 401) {
      sessionStorage.removeItem(SECRET_KEY);
      setSecret("");
      setError("密钥无效或已过期，请重新输入");
      return;
    }
    setError(null);
    setStats(await statsRes.json());
    setSessions(await sessionsRes.json());
    setDevices(await devicesRes.json());
  }, []);

  const POLL_INTERVAL_MS = 5000;

  useEffect(() => {
    if (!secret) return;
    fetchDashboard();
    const interval = setInterval(fetchDashboard, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [secret, fetchDashboard]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputSecret.trim()) return;
    sessionStorage.setItem(SECRET_KEY, inputSecret.trim());
    setSecret(inputSecret.trim());
    setInputSecret("");
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SECRET_KEY);
    setSecret("");
    setStats(null);
    setSessions([]);
    setDevices([]);
  };

  if (!secret) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>Dashboard 登录</CardTitle>
            <CardDescription>请输入 Admin 密钥（环境变量 DASHBOARD_SECRET）</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="secret">密钥</Label>
                <Input
                  id="secret"
                  type="password"
                  placeholder="DASHBOARD_SECRET"
                  value={inputSecret}
                  onChange={(e) => setInputSecret(e.target.value)}
                  autoFocus
                />
              </div>
              {error && (
                <p className="text-sm text-red-600">{error}</p>
              )}
              <Button type="submit" className="w-full">登录</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Agent Gateway Dashboard</h1>
          <div className="flex gap-2">
            <Button variant="outline" onClick={fetchDashboard}>刷新</Button>
            <Button variant="ghost" onClick={handleLogout}>退出</Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>当前会话数</CardDescription>
              <CardTitle className="text-3xl">{stats?.sessions ?? "-"}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>已注册设备数</CardDescription>
              <CardTitle className="text-3xl">{stats?.devices ?? "-"}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>会话连接</CardTitle>
            <CardDescription>当前 WebSocket 连接（operator / node），每 {POLL_INTERVAL_MS / 1000} 秒自动刷新</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>sessionKey</TableHead>
                  <TableHead>role</TableHead>
                  <TableHead>deviceId</TableHead>
                  <TableHead>capabilities</TableHead>
                  <TableHead>connectedAt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">暂无连接</TableCell>
                  </TableRow>
                ) : (
                  sessions.map((row) => (
                    <TableRow key={row.sessionKey}>
                      <TableCell className="font-mono text-xs">{row.sessionKey}</TableCell>
                      <TableCell>{row.role}</TableCell>
                      <TableCell>{row.deviceId}</TableCell>
                      <TableCell>{row.capabilities.join(", ") || "-"}</TableCell>
                      <TableCell>{new Date(row.connectedAt).toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>已注册设备</CardTitle>
            <CardDescription>已配对的 deviceId 列表，每 {POLL_INTERVAL_MS / 1000} 秒自动刷新</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>deviceId</TableHead>
                  <TableHead>createdAt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {devices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center text-muted-foreground">暂无设备</TableCell>
                  </TableRow>
                ) : (
                  devices.map((row) => (
                    <TableRow key={row.deviceId}>
                      <TableCell className="font-mono">{row.deviceId}</TableCell>
                      <TableCell>{row.createdAt ? new Date(row.createdAt).toLocaleString() : "-"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
