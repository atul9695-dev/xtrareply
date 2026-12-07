import React from 'react';
import { UserRound, Hash, IndianRupee, RotateCcw, Sparkles } from 'lucide-react';
import { CustomerContext } from '../types';

interface CustomerContextBarProps {
  context: CustomerContext;
  agentName: string;
  compactMode: boolean;
  onChange: (next: CustomerContext) => void;
  onReset: () => void;
}

export const CustomerContextBar: React.FC<CustomerContextBarProps> = ({
  context,
  agentName,
  compactMode,
  onChange,
  onReset,
}) => {
  const hasAny =
    Boolean(context.name.trim()) ||
    Boolean(context.orderId.trim()) ||
    Boolean(context.amount.trim());

  return (
    <section className="hero-anim bg-gradient-to-r from-indigo-50/90 via-white to-amber-50/70 rounded-2xl border border-indigo-200/70 px-3.5 py-2.5 shadow-2xs">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#312E81] shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
          <span>Active Chat Auto-Fill</span>
        </div>

        <div
          className={`flex-1 grid gap-2 ${
            compactMode ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
          }`}
        >
          <div className="relative">
            <UserRound className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              id="ctx-customer-name"
              aria-label="Customer Name for auto-fill"
              type="text"
              value={context.name}
              onChange={(e) => onChange({ ...context, name: e.target.value })}
              placeholder="Customer {Name}"
              className="w-full h-8 pl-8 pr-2.5 text-xs bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/25 focus:border-[#4F46E5]"
            />
          </div>

          <div className="relative">
            <Hash className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              id="ctx-order-id"
              aria-label="Order ID for auto-fill"
              type="text"
              value={context.orderId}
              onChange={(e) => onChange({ ...context, orderId: e.target.value })}
              placeholder="{Order_ID} (e.g. XS-1024)"
              className="w-full h-8 pl-8 pr-2.5 text-xs font-mono bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/25 focus:border-[#4F46E5]"
            />
          </div>

          <div className="relative">
            <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              id="ctx-amount"
              aria-label="Amount for auto-fill"
              type="text"
              value={context.amount}
              onChange={(e) => onChange({ ...context, amount: e.target.value })}
              placeholder="{Amount} (optional)"
              className="w-full h-8 pl-8 pr-2.5 text-xs font-mono bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/25 focus:border-[#4F46E5]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto shrink-0">
          {!compactMode && (
            <span className="hidden xl:inline text-[11px] text-slate-500">
              Auto: <code className="text-[#4F46E5]">{`{Agent_Name}`}</code>={agentName}
            </span>
          )}
          {hasAny && (
            <button
              onClick={onReset}
              title="Clear current customer details for next chat"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white cursor-pointer transition"
            >
              <RotateCcw className="w-3 h-3" />
              Next Chat
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
