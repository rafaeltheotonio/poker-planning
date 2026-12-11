"use client";

import React from "react";
import { useTranslation } from "react-i18next";
import type { Team } from "./useSession";

interface VoteSummaryProps {
    participants: { team: Team | null; selectedCard: string | null }[];
}

// Times com média própria (organizador e "sem time" entram só na média geral).
const TEAM_AVERAGES: { team: Team; labelKey: string; dot: string }[] = [
    { team: "dev", labelKey: "teamDev", dot: "bg-blue-500" },
    { team: "qa", labelKey: "teamQA", dot: "bg-green-500" },
    { team: "ux", labelKey: "teamUX", dot: "bg-pink-500" },
];

function toValidVotes (cards: (string | null)[]): number[] {
    return cards
        .filter((v): v is string => !!v && !isNaN(Number(v)) && Number(v) > 0)
        .map(Number);
}

function averageOf (votes: number[]): number {
    return votes.reduce((sum, val) => sum + val, 0) / votes.length;
}

export default function VoteSummary ({ participants }: VoteSummaryProps) {
    const { t } = useTranslation("common");
    const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

    const validVotes = toValidVotes(participants.map(p => p.selectedCard));

    const teamAverages = TEAM_AVERAGES
        .map(({ team, labelKey, dot }) => ({
            labelKey,
            dot,
            votes: toValidVotes(participants.filter(p => p.team === team).map(p => p.selectedCard)),
        }))
        .filter(item => item.votes.length > 0);


    const average = validVotes.length > 0
        ? (validVotes.reduce((sum, val) => sum + val, 0) / validVotes.length).toFixed(1)
        : "N/A";



    return (
        <div className="flex w-full border-t border-gray-300 pt-4 bg-gray-50 rounded-lg shadow-lg pb-4" style={{ height: "12em" }}>

            <VoteSummary.VoteCount validVotes={validVotes} />

            <div className="w-1/2 flex items-center justify-start gap-6 pl-6">

                <div className="flex flex-col items-center">
                    <div className="text-gray-600 text-sm">{t("average")}:</div>
                    <div className="text-4xl font-bold text-gray-800">
                        {
                            new Intl.NumberFormat().format(Number(average))
                        }
                    </div>
                </div>

                {
                    teamAverages.length > 0 && (
                        <div className="flex flex-col gap-1 border-l border-gray-300 pl-6">
                            {
                                teamAverages.map(({ labelKey, dot, votes }) => (
                                    <div key={labelKey} className="flex items-center gap-2 text-gray-700">
                                        <span className={`w-3 h-3 rounded-full ${dot}`} />
                                        <span className="text-sm w-10">{t(labelKey)}</span>
                                        <span className="text-xl font-bold text-gray-800">{format.format(averageOf(votes))}</span>
                                        <span className="text-xs text-gray-500">({votes.length} {t("votes")})</span>
                                    </div>
                                ))
                            }
                        </div>
                    )
                }

                {/* <VoteSummary.AgreementComponent validVotes={validVotes} /> */}
            </div>

        </div>
    );
}

VoteSummary.VoteCount = function VoteCount ({ validVotes }: { validVotes: number[] }) {
    const voteCounts: { [key: number]: number } = {};
    validVotes.forEach(vote => {
        voteCounts[vote] = (voteCounts[vote] || 0) + 1;
    });
    const maxVotes = Math.max(...Object.values(voteCounts));

    return (
        <div className="w-1/2 flex flex-wrap items-end justify-end pr-4">
            {
                Object.entries(voteCounts).map(([value, count]) => (
                    <VoteSummary.VoteCountCard key={value} value={value} count={count} maxVotes={maxVotes} />
                ))
            }
        </div>
    );
};

VoteSummary.VoteCountCard = function VoteCountCard ({ value, count, maxVotes }: { value: string, count: number, maxVotes: number }) {
    const { t } = useTranslation("common");
    return (
        <div key={value} className="flex flex-col items-center mx-2">

            <div className="flex flex-col-reverse items-center">

                <div className="border border-gray-800 bg-white shadow-lg text-gray-800 font-bold w-12 h-12 flex items-center justify-center rounded-lg">
                    {value}
                </div>

                <div
                    className="w-6 bg-gradient-to-b from-gray-700 to-gray-500 rounded-t-lg"
                    style={{
                        height: `${(count / maxVotes) * 100}px`,
                        minHeight: "10px",
                    }}
                />
            </div>
            <span className="text-xs text-gray-600 mt-1">{count} {t("votes")}</span>
        </div>
    )
};


VoteSummary.AgreementComponent = function AgreementComponent ({ validVotes }: { validVotes: number[] }) {
    const { t } = useTranslation("common");

    const agreement = validVotes.length > 1
        ? 1 - (Math.max(...validVotes) - Math.min(...validVotes)) / Math.max(...validVotes)
        : 1;

    let agreementColor = "bg-green-500";
    let agreementEmoji = "🎯";

    if (agreement > 0.8) {
        agreementColor = "bg-green-500";
        agreementEmoji = "😁";
    } else if (agreement > 0.5) {
        agreementColor = "bg-yellow-500";
        agreementEmoji = "😐";
    } else {
        agreementColor = "bg-red-500";
        agreementEmoji = "😡";
    }

    return (
        <div className="flex flex-col items-center">
            <div className="text-gray-600 text-sm">{t("agreement")}:</div>
            <div
                className={`w-12 h-12 flex items-center justify-center rounded-full shadow-md text-white text-2xl ${agreementColor}`}
            >
                {agreementEmoji}
            </div>
        </div>
    );
};
