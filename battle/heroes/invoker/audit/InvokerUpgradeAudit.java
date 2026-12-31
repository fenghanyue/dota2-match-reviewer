package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.n;
import java.util.List;

/** Having the Scepter modifier and selecting an orb are separate observations. */
final class InvokerUpgradeAudit implements UpgradeAudit.Probe {
    public List<String> fields(ReplayExport game, int slot, int handle) {
        return List.of("" + game.upgrades.hasUpgrade(handle, true),
                       "" + n(game.roster.heroes[slot], "m_nScepterUpgradeID"));
    }
}
