import React from 'react';
import {
  Gauge,
  Info,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import { OperationalRecord, ThresholdConfig } from '../types';
import {
  WATER_WASH_DECISION_RULES,
} from '../data/initialData';

interface PerformanceIndexCardProps {
  latestRecord?: OperationalRecord;
  thresholds: ThresholdConfig;
  hasBaseline: boolean;
}

export const PerformanceIndexCard: React.FC<PerformanceIndexCardProps> = ({
  latestRecord,
  thresholds,
  hasBaseline,
}) => {
  // Status flags for all 3 parameters
  const isPrInvalid = Boolean(latestRecord && (latestRecord.P1_7 <= 0 || latestRecord.P3_0 <= 0 || latestRecord.pr <= 0));
  const isP3Invalid = Boolean(latestRecord && latestRecord.P3_0 <= 0);
  const isPowerInvalid = Boolean(latestRecord && latestRecord.realPower <= 0);

  const prMet = Boolean(!isPrInvalid && latestRecord?.prThresholdReached);
  const p3Met = Boolean(!isP3Invalid && latestRecord?.p3ThresholdReached);
  const powerMet = Boolean(!isPowerInvalid && latestRecord?.powerThresholdReached);

  const thresholdsMetCount =
    latestRecord?.thresholdsMetCount ??
    [prMet, p3Met, powerMet].filter(Boolean).length;

  const isEvaluated = Boolean(hasBaseline && latestRecord && latestRecord.overallStatus !== 'INSUFFICIENT DATA');

  const isRecommendWW =
    isEvaluated &&
    (latestRecord?.overallStatus === 'RECOMMEND WATER WASH' ||
      thresholdsMetCount >= WATER_WASH_DECISION_RULES.minIndicatorsMet);

  const isCaution =
    isEvaluated &&
    !isRecommendWW &&
    (latestRecord?.overallStatus === 'CAUTION' ||
      latestRecord?.overallStatus === 'MONITORING' ||
      thresholdsMetCount === 2);

  const isNormal = isEvaluated && !isRecommendWW && !isCaution;

  let badgeColor = 'bg-slate-100 text-slate-700 border-slate-300';
  let badgeText = 'AWAITING DATA';
  let activeSegmentColor = 'bg-slate-300';

  if (isEvaluated) {
    if (isRecommendWW) {
      badgeColor = 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
      badgeText = 'WATER WASH (3/3)';
      activeSegmentColor = 'bg-rose-600';
    } else if (isCaution) {
      badgeColor = 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
      badgeText = 'CAUTION (2/3)';
      activeSegmentColor = 'bg-amber-500';
    } else {
      badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
      badgeText = 'NORMAL (0–1/3)';
      activeSegmentColor = 'bg-emerald-500';
    }
  }

  return (
    <div className="bg-white rounded-md border border-slate-200 p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-slate-900 text-amber-400 flex items-center justify-center shrink-0 shadow-2xs">
            <Gauge className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Parameter Melebihi Ambang Batas</span>
              <span className={`text-[10px] px-2 py-0.5 rounded border ${badgeColor}`}>
                {badgeText}
              </span>
              <div
                className="group relative cursor-help inline-flex items-center"
                title="Rule Logic (1 - 3):&#10;• 1 RECOMMEND WW: 3/3 parameter melampaui ambang batas&#10;• 2 CAUTION: 2/3 parameter melampaui ambang batas&#10;• 3 NORMAL: 0–1/3 parameter melampaui ambang batas"
              >
                <HelpCircle className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-600 transition-colors" />
              </div>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Evaluasi langsung 3 parameter utama: PR, P3.0, dan Real Power
            </p>
          </div>
        </div>

        {/* Count Highlight */}
        <div className="flex items-baseline gap-1.5 self-start sm:self-auto">
          <span className="text-2xl font-black text-slate-900 tracking-tight">
            {isEvaluated ? thresholdsMetCount : '—'}
          </span>
          <span className="text-xs font-semibold text-slate-400">/ 3</span>
        </div>
      </div>

      {/* 3-Segment Parameter Meter */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((step) => {
            const isFilled = isEvaluated && thresholdsMetCount >= step;
            return (
              <div
                key={step}
                className={`h-3 rounded-full transition-all duration-300 ${
                  isFilled ? activeSegmentColor : 'bg-slate-100 border border-slate-200'
                }`}
              />
            );
          })}
        </div>

        {/* Scale labels */}
        <div className="grid grid-cols-3 gap-2 text-[10px] font-mono pt-0.5">
          <span className={isNormal ? 'text-emerald-700 font-bold' : 'text-slate-400'}>0–1/3 (Normal)</span>
          <span className={`text-center ${isCaution ? 'text-amber-700 font-bold' : 'text-slate-400'}`}>2/3 (Caution)</span>
          <span className={`text-right ${isRecommendWW ? 'text-rose-700 font-bold' : 'text-slate-400'}`}>3/3 (Water Wash)</span>
        </div>
      </div>

      {/* Physical Data Quality Warning */}
      {latestRecord?.hasPhysicalDataError && (
        <div className="p-3 bg-rose-50 border border-rose-300 rounded text-xs text-rose-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold text-rose-900">Peringatan Kualitas Data: Data tidak wajar, cek input!</span>
            <p className="text-[11px] text-rose-800">
              {latestRecord.dataQualityWarning || 'Besaran fisik gas turbin harus bernilai positif (> 0).'}
            </p>
            <p className="text-[10px] text-rose-700 font-medium">
              Penyebut evaluasi tetap dihitung dari {latestRecord.evaluatedIndicatorsCount} parameter (tidak diturunkan diam-diam).
            </p>
          </div>
        </div>
      )}

      {/* 3 Parameters Breakdown Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
        <div className={`p-2.5 rounded border text-xs space-y-1 ${isPrInvalid ? 'bg-rose-50/60 border-rose-300' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-800">PR</span>
            <span className={isPrInvalid ? 'text-rose-700 font-bold' : prMet ? 'text-rose-600 font-bold' : 'text-emerald-700 font-semibold'}>
              {isPrInvalid ? 'Data Error' : prMet ? `Melebihi (≥${thresholds.prWWThreshold}%)` : 'Normal'}
            </span>
          </div>
        </div>

        <div className={`p-2.5 rounded border text-xs space-y-1 ${isP3Invalid ? 'bg-rose-50/60 border-rose-300' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-800">P3.0</span>
            <span className={isP3Invalid ? 'text-rose-700 font-bold' : p3Met ? 'text-rose-600 font-bold' : 'text-emerald-700 font-semibold'}>
              {isP3Invalid ? 'Data Error' : p3Met ? `Melebihi (≥${thresholds.p3WWThreshold}%)` : 'Normal'}
            </span>
          </div>
        </div>

        <div className={`p-2.5 rounded border text-xs space-y-1 ${isPowerInvalid ? 'bg-rose-50/60 border-rose-300' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-800">Real Power</span>
            <span className={isPowerInvalid ? 'text-rose-700 font-bold' : powerMet ? 'text-rose-600 font-bold' : 'text-emerald-700 font-semibold'}>
              {isPowerInvalid ? 'Data Error' : powerMet ? `Melebihi (≥${thresholds.powerWWThreshold}%)` : 'Normal'}
            </span>
          </div>
        </div>
      </div>

      {/* Decision Rules Card */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
          <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
            <Info className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Rule Logic — Aturan Keputusan Evaluasi Water Wash (1 - 3):</span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 font-medium">Status Gerbang Rekomendasi WW:</span>
            {isRecommendWW ? (
              <span className="font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                Terpenuhi ({thresholdsMetCount}/3 Parameter Lolos)
              </span>
            ) : (
              <span className="font-medium text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                {thresholdsMetCount}/3 Parameter Lolos
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] leading-relaxed">
          <div className="p-2.5 bg-white rounded border border-slate-200/80 space-y-1">
            <div className="font-bold text-rose-700 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0"></span>
              <span>1 RECOMMEND WATER WASH</span>
            </div>
            <p className="text-slate-600 text-[11px]">
              <strong>Semua 3 dari 3 parameter</strong> (PR, P3.0, Real Power) melampaui ambang batas deteriorasi (<strong>3/3</strong>).
            </p>
          </div>

          <div className="p-2.5 bg-white rounded border border-slate-200/80 space-y-1">
            <div className="font-bold text-amber-700 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
              <span>2 CAUTION</span>
            </div>
            <p className="text-slate-600 text-[11px]">
              <strong>2 dari 3 parameter</strong> melampaui ambang batas deteriorasi (<strong>2/3</strong>).
            </p>
          </div>

          <div className="p-2.5 bg-white rounded border border-slate-200/80 space-y-1">
            <div className="font-bold text-emerald-700 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0"></span>
              <span>3 NORMAL</span>
            </div>
            <p className="text-slate-600 text-[11px]">
              <strong>0 atau 1 dari 3 parameter</strong> melampaui ambang batas deteriorasi (<strong>0–1/3</strong>).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
