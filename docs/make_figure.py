"""
Draw the README chart from docs/gas.json (written by scripts/gas-report.js).

    python docs/make_figure.py
"""
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

HERE = Path(__file__).resolve().parent
THEMES = {
    "light": dict(bg="#ffffff", ink="#1f2328", muted="#59636e", grid="#d1d9e0", bar="#257de0"),
    "dark": dict(bg="#0d1117", ink="#f0f6fc", muted="#9198a1", grid="#3d444d", bar="#338ced"),
}
BASE_TX = 21000  # what every Ethereum transaction pays before running any code


def draw(theme, gas):
    t = THEMES[theme]
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 11})
    fig, ax = plt.subplots(figsize=(8, 2.9), dpi=200)
    fig.patch.set_facecolor(t["bg"])
    ax.set_facecolor(t["bg"])
    rows = [("First ticket claimed\nin a tier", gas["first_claim_of_a_tier"]),
            ("Every later ticket\nin that tier", gas["later_claim_of_a_tier"])]
    for y, (label, value) in zip((1, 0), rows):
        ax.barh(y, value, height=0.42, color=t["bar"], zorder=2)
        ax.text(value + 900, y, f"{value:,} gas", va="center", color=t["ink"], fontsize=10.5)
    ax.axvline(BASE_TX, color=t["muted"], lw=1.2, ls=(0, (4, 3)), zorder=3)
    ax.text(BASE_TX + 700, 1.42, "21,000: a plain ETH transfer", color=t["muted"], fontsize=9.5, va="center")
    ax.set_yticks([1, 0], [r[0] for r in rows], color=t["ink"])
    ax.set_xlim(0, 85000)
    ax.set_ylim(-0.45, 1.65)
    ax.xaxis.set_major_formatter(lambda v, _: f"{v / 1000:.0f}k")
    ax.set_xlabel("Gas used per claim transaction (Ganache, solc 0.8.19)", color=t["muted"])
    ax.tick_params(colors=t["muted"], length=0)
    ax.grid(axis="x", color=t["grid"], lw=0.6, alpha=0.6, zorder=0)
    for side in ax.spines.values():
        side.set_visible(False)
    diff = gas["first_claim_of_a_tier"] - gas["later_claim_of_a_tier"]
    fig.suptitle(f"The first claim in each tier costs {diff:,} more gas", x=0.01, ha="left", y=0.98,
                 color=t["ink"], fontsize=13, fontweight="bold")
    fig.text(0.01, 0.855, "Writing a storage slot that is zero costs 20,000 gas; updating a non-zero one costs 2,900.",
             color=t["muted"], fontsize=9.5)
    fig.tight_layout(rect=(0, 0, 1, 0.86))
    path = HERE / "img" / f"gas_{theme}.png"
    path.parent.mkdir(exist_ok=True)
    fig.savefig(path, facecolor=t["bg"])
    plt.close(fig)
    return path


if __name__ == "__main__":
    gas = json.loads((HERE / "gas.json").read_text())
    for theme in THEMES:
        print(draw(theme, gas))
