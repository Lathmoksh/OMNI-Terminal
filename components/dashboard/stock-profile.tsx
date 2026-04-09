"use client";

import { Card } from "@/components/ui/card";
import { Building, Calendar, TrendingUp, Percent } from "lucide-react";
import type { EntityProfile } from "@/lib/types";

interface StockProfileProps {
  entity: EntityProfile;
}

export function StockProfile({ entity }: StockProfileProps) {
  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm">
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center gap-2">
          <Building className="h-5 w-5 text-[#FF7A00]" />
          <h3 className="text-lg font-semibold text-[#F5F5F5]">Stock Profile</h3>
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-14 h-14 rounded-xl bg-[#FF7A00]/10 border border-[#FF7A00]/30 flex items-center justify-center">
            <span className="text-xl font-bold text-[#FF7A00] font-mono">
              {entity.symbol.substring(0, 2)}
            </span>
          </div>
          <div>
            <h4 className="text-lg font-bold text-[#F5F5F5]">{entity.symbol}</h4>
            <p className="text-sm text-[#9CA3AF]">{entity.companyName}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <ProfileItem label="Sector" value={entity.sector} />
          <ProfileItem label="Market Cap" value={entity.marketCap} />
          <ProfileItem
            label="P/E Ratio"
            value={entity.pe.toFixed(2)}
            icon={<TrendingUp className="h-3 w-3" />}
          />
          <ProfileItem label="Beta" value={entity.beta.toFixed(2)} />
          {entity.earningsDate && (
            <ProfileItem
              label="Earnings Date"
              value={entity.earningsDate}
              icon={<Calendar className="h-3 w-3" />}
            />
          )}
          {entity.deliveryPercent && (
            <ProfileItem
              label="Delivery %"
              value={`${entity.deliveryPercent}%`}
              icon={<Percent className="h-3 w-3" />}
            />
          )}
          {entity.promoterHolding && (
            <ProfileItem
              label="Promoter Holding"
              value={`${entity.promoterHolding}%`}
              className="col-span-2"
            />
          )}
        </div>
      </div>
    </Card>
  );
}

function ProfileItem({
  label,
  value,
  icon,
  className = "",
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`p-3 rounded-lg bg-[#1A1A1A]/50 ${className}`}>
      <p className="text-xs text-[#9CA3AF] mb-1">{label}</p>
      <div className="flex items-center gap-1">
        {icon && <span className="text-[#FF7A00]">{icon}</span>}
        <span className="text-sm font-medium text-[#F5F5F5]">{value}</span>
      </div>
    </div>
  );
}
