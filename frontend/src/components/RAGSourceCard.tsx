/**
 * RAGSourceCard - RAG鐭ヨ瘑鏉ユ簮寮曠敤鍗＄墖
 * 
 * 鏄剧ずAgent鎺ㄧ悊鏃跺紩鐢ㄧ殑鐭ヨ瘑搴撴潵婧? * 鏀寔灞曞紑鏌ョ湅璇︾粏鍐呭
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, ExternalLink, ChevronDown, ChevronUp, Database } from 'lucide-react';

interface RAGSource {
  document_id: string;
  title: string;
  section?: string;
  content_snippet?: string;
  relevance_score: number;
  azure_service: string;
}

interface RAGSourceCardProps {
  sources: RAGSource[];
  compact?: boolean;
}

export function RAGSourceCard({ sources, compact = false }: RAGSourceCardProps) {
  const [expanded, setExpanded] = useState(false);

  if (!sources || sources.length === 0) return null;

  const getScoreColor = (score: number) => {
    if (score >= 0.9) return '#16A36A';
    if (score >= 0.8) return '#2563EB';
    return '#E99A20';
  };

  return (
    <div className="mt-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-xs text-[#94A3B8] hover:text-[#64748B] transition-colors"
      >
        <Database className="w-3 h-3" />
        <span>{sources.length} knowledge source{sources.length > 1 ? 's' : ''}</span>
        {expanded ? (
          <ChevronUp className="w-3 h-3" />
        ) : (
          <ChevronDown className="w-3 h-3" />
        )}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-2 space-y-2">
              {sources.map((source, index) => (
                <motion.div
                  key={source.document_id}
                  initial={{ x: -10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-sm p-3"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <BookOpen className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                      <span className="text-xs font-medium text-[#334155] truncate">
                        {source.title}
                      </span>
                    </div>
                    <div
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0"
                      style={{
                        color: getScoreColor(source.relevance_score),
                        backgroundColor: `${getScoreColor(source.relevance_score)}20`,
                      }}
                    >
                      {(source.relevance_score * 100).toFixed(0)}%
                    </div>
                  </div>

                  {/* Section */}
                  {source.section && (
                    <div className="text-[10px] text-[#94A3B8] mb-2 flex items-center gap-1">
                      <ExternalLink className="w-2.5 h-2.5" />
                      {source.section}
                    </div>
                  )}

                  {/* Content snippet */}
                  {!compact && source.content_snippet && (
                    <div className="text-[11px] text-[#64748B] leading-relaxed italic border-l-2 border-[#2563EB]/30 pl-2">
                      "{source.content_snippet}"
                    </div>
                  )}

                  {/* Azure service badge */}
                  <div className="mt-2 flex items-center gap-1">
                    <span className="text-[9px] text-[#94A3B8] bg-[#E2E8F0] px-1.5 py-0.5 rounded">
                      {source.azure_service}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
