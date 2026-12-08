import { useEffect, useState } from 'react';
import { Truck, CheckCircle2, AlertCircle } from 'lucide-react';
import { checkApiHealth } from '../services/healthService';

function LandingPage() {
  const [apiState, setApiState] = useState({
    status: 'checking',
    message: 'Checking backend connection...',
  });

  useEffect(() => {
    let isMounted = true;

    const verifyConnection = async () => {
      try {
        const data = await checkApiHealth();
        if (isMounted && data?.status === 'ok') {
          setApiState({
            status: 'connected',
            message: `Backend connected (${data.service})`,
          });
        }
      } catch {
        if (isMounted) {
          setApiState({
            status: 'error',
            message: 'Backend unavailable',
          });
        }
      }
    };

    verifyConnection();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white">
          <Truck className="h-6 w-6" />
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          LogisticsFlow
        </h1>
        <p className="mt-2 text-base font-medium text-slate-600">
          Last-Mile Delivery Management System
        </p>

        <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          Project initialization successful.
        </div>

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">
          {apiState.status === 'connected' && (
            <>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{apiState.message}</span>
            </>
          )}
          {apiState.status === 'error' && (
            <>
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <span>{apiState.message}</span>
            </>
          )}
          {apiState.status === 'checking' && <span>{apiState.message}</span>}
        </div>
      </section>
    </main>
  );
}

export default LandingPage;
