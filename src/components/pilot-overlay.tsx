/**
 * Static, logic-free overlay for the Warehouse Ops pilot offer.
 * No state, no effects, no handlers: plain markup + CSS.
 * It reserves its height through --grok-banner-h, which the app shell already
 * uses for margin-top and height, so the app below is not covered.
 */
const CHECKOUT_URL = "https://whop.com/checkout/plan_SNBhtih8MY8Vf";
const PRODUCT_URL = "https://whop.com/lvlltd/warehouse-ops-teams/";

const CSS = `
:root{--grok-banner-h:7.5rem}
@media (max-width:899px){:root{--grok-banner-h:12.25rem}}
.wo-top{position:fixed;top:0;left:0;right:0;height:var(--grok-banner-h);z-index:90;overflow:hidden;box-sizing:border-box;background:#0f172a;color:#f8fafc;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column}
.wo-top *{box-sizing:border-box}
.wo-a{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:0 16px;height:3.5rem;flex:none}
.wo-title{font-size:15px;font-weight:700;line-height:1.15;letter-spacing:-.01em;margin:0}
.wo-sub{font-size:11.5px;color:#cbd5e1;margin:2px 0 0;line-height:1.2}
.wo-cta{display:flex;flex-direction:column;align-items:flex-end;gap:2px}
.wo-btn{display:inline-block;background:#f59e0b;color:#111827!important;font-weight:700;font-size:13px;line-height:1;padding:8px 14px;border-radius:8px;text-decoration:none}
.wo-btn:hover{background:#fbbf24}
.wo-then{font-size:10.5px;color:#cbd5e1;line-height:1.2;margin:0;text-align:right}
.wo-feats{display:grid;grid-template-columns:repeat(3,1fr);gap:0;border-top:1px solid #1e293b;flex:none;height:2.75rem}
.wo-feats p{margin:0;padding:5px 16px;font-size:11px;line-height:1.3;color:#e2e8f0;border-right:1px solid #1e293b;overflow:hidden}
.wo-feats p:last-child{border-right:0}
.wo-banner{flex:1;display:flex;align-items:center;justify-content:center;background:#b45309;color:#fff;font-size:12px;font-weight:600;letter-spacing:.01em}
.wo-foot{box-sizing:border-box;padding:10px 16px;background:#0f172a;color:#cbd5e1;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:12px;line-height:1.45;text-align:center}
.wo-foot a{color:#fbbf24;text-decoration:underline}
.wo-foot p{margin:0}
@media (max-width:899px){
.wo-a{flex-direction:column;align-items:stretch;justify-content:center;gap:6px;height:6.25rem}
.wo-cta{align-items:stretch}
.wo-btn{text-align:center;padding:9px 12px}
.wo-then{text-align:center}
.wo-feats{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;height:3.5rem}
.wo-feats p{flex:0 0 86vw;scroll-snap-align:start}
}
`;

export function PilotTopBar() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <header className="wo-top" data-pilot-overlay="top">
        <div className="wo-a">
          <div>
            <h1 className="wo-title">Warehouse Ops for Microsoft Teams</h1>
            <p className="wo-sub">Works with Fishbowl Inventory</p>
          </div>
          <div className="wo-cta">
            <a className="wo-btn" href={CHECKOUT_URL} target="_blank" rel="noopener noreferrer">
              Start the 30-day pilot, $149
            </a>
            <p className="wo-then">
              Then $79/month. Cancel anytime. Full refund if we can't connect within 7 days.
            </p>
          </div>
        </div>
        <div className="wo-feats">
          <p>
            Fishbowl orders inside Teams: open sales orders, work orders and short picks where your
            team already works.
          </p>
          <p>
            Every exception has an owner: short picks, PO variances and credit holds go to the right
            person in Teams.
          </p>
          <p>
            Live, read-only by default: refreshed about every minute from your own Fishbowl server,
            with an optional edit mode.
          </p>
        </div>
        <div className="wo-banner" role="status">
          This board shows sample data.
        </div>
      </header>
    </>
  );
}

export function PilotFooter() {
  return (
    <footer className="wo-foot" data-pilot-overlay="footer">
      <p>
        <a href="mailto:support@lvlltd.com">support@lvlltd.com</a>
        {" · "}
        <a href={PRODUCT_URL} target="_blank" rel="noopener noreferrer">
          Refund policy
        </a>
      </p>
      <p>
        Fishbowl is a trademark of Fishbowl Solutions, LLC. LVL LTD is not affiliated with or
        endorsed by Fishbowl.
      </p>
    </footer>
  );
}
