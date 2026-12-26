export type ApprovedPlayer = {
  registrationId: string;
  fullName: string;
  mobileNumber: string;
  role: string;
  village?: string;
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => {
  const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return entities[character];
});

export function approvedPlayersPrintHtml(players: ApprovedPlayer[]): string {
  const rows = players.map((player, index) => `<tr>${[
    String(index + 1), player.registrationId, player.fullName, player.mobileNumber, player.role, player.village ?? "",
  ].map((value) => `<td>${escapeHtml(value)}</td>`).join("")}</tr>`).join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MALLA B - Approved players</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    body { margin: 24px; color: #172033; font-family: Arial, "Nirmala UI", sans-serif; }
    .toolbar { margin-bottom: 24px; }
    button { padding: 10px 16px; cursor: pointer; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    thead { display: table-header-group; }
    th, td { padding: 8px; border: 1px solid #cbd5e1; text-align: left; overflow-wrap: anywhere; }
    th { background: #edf2f7; }
    tr { break-inside: avoid; }
    .credit, .heading { border: 0; background: white; }
    .credit { text-align: right; font-size: 10px; font-weight: normal; }
    .heading { padding: 8px 0 16px; }
    h1 { margin: 0 0 6px; font-size: 22px; }
    .kannada-title { margin: 0 0 8px; font-size: 18px; font-weight: bold; }
    p { margin: 0; }
    @media print { body { margin: 0; } .toolbar { display: none; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" onclick="window.print()">Download PDF / Print</button>
    <p>Choose "Save as PDF" as the destination. Turn off browser headers and footers for a clean list.</p>
  </div>
  <table>
    <thead>
      <tr><th class="credit" colspan="6">Developed by Jakeer sasanoor</th></tr>
      <tr><th class="heading" colspan="6"><h1>MALLA B Premier League - Season 2</h1><p class="kannada-title" lang="kn">MPL SEASON - 2</p><p>Approved players (${players.length})</p></th></tr>
      <tr><th>No.</th><th>Registration ID</th><th>Name</th><th>Mobile</th><th>Role</th><th>Village / location</th></tr>
    </thead>
    <tbody>${rows || '<tr><td colspan="6">No approved players yet.</td></tr>'}</tbody>
  </table>
  <script>window.addEventListener("load", () => window.print());</script>
</body>
</html>`;
}
