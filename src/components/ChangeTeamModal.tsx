"use client";

import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { FiXCircle } from "react-icons/fi";
import type { Team } from "./useSession";
import { TEAMS } from "./teams";

interface ChangeTeamModalProps {
  currentTeam: Team | null;
  onConfirm: (team: Team | null) => void;
  onClose: () => void;
}

export default function ChangeTeamModal ({ currentTeam, onConfirm, onClose }: ChangeTeamModalProps) {
  const { t } = useTranslation("common");
  const [team, setTeam] = useState<string>(currentTeam ?? "");

  function handleSubmit (event: React.FormEvent) {
    event.preventDefault();
    onConfirm((team || null) as Team | null);
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-[90%] max-w-md p-6 rounded shadow relative"
      >
        <button
          type="button"
          className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
          onClick={onClose}
        >
          <FiXCircle size={20} />
        </button>

        <h2 className="text-xl font-bold mb-3">{t("changeTeam")}</h2>

        <label className="block text-gray-700 font-medium mb-1">{t("yourTeam")}</label>
        <div className="relative">
          <select
            autoFocus
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-700 text-lg shadow-sm appearance-none bg-white"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
          >
            <option value="">{t("teamPlaceholder")}</option>
            {TEAMS.map((t_item) => (
              <option key={t_item.value} value={t_item.value}>
                {t(t_item.labelKey)}
              </option>
            ))}
          </select>
          {team && (
            <span
              className={`absolute right-10 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ${TEAMS.find((t_item) => t_item.value === team)?.color}`}
            />
          )}
        </div>

        <div className="flex justify-end mt-4 space-x-2">
          <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded">
            {t("save")}
          </button>
          <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-300 hover:bg-gray-400 rounded">
            {t("cancel")}
          </button>
        </div>
      </form>
    </div>
  );
}
