import { useQuery } from "@tanstack/react-query";
import { apiGet, type Solution } from "../api/client";

const percent = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 });
const depth = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/** Publishable solutions of the library, by increasing depth (FR-010). */
export function SolutionsPage() {
  const solutions = useQuery({
    queryKey: ["solutions"],
    queryFn: () => apiGet<Solution[]>("/solutions"),
  });

  if (solutions.isPending) {
    return <p className="text-slate-400">Chargement des solutions…</p>;
  }
  if (solutions.isError) {
    return (
      <p role="alert" className="text-red-400">
        Impossible de charger les solutions : {solutions.error.message}
      </p>
    );
  }
  if (solutions.data.length === 0) {
    return <p className="text-slate-400">Aucune solution publiable dans la bibliothèque.</p>;
  }
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Bibliothèque de solutions</h2>
      <table className="w-full text-left text-sm">
        <thead className="text-slate-400">
          <tr>
            <th className="py-1">Profondeur</th>
            <th>Tranche</th>
            <th>Profil de réalisation</th>
            <th>Exploitabilité</th>
          </tr>
        </thead>
        <tbody>
          {solutions.data.map((solution) => (
            <tr key={solution.fingerprint} className="border-t border-slate-800">
              <td className="py-1">{depth.format(solution.depth)} bb</td>
              <td>{solution.tranche}</td>
              <td>
                {solution.profile_name} v{solution.profile_version}
              </td>
              <td>{percent.format(solution.nash_conv_percent)} % du pot</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-slate-500">
        Exploitabilité relative au modèle et au profil de réalisation d’équité, pas au jeu réel.
      </p>
    </section>
  );
}
