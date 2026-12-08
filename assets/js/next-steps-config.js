// Next Steps tools (check-in, DISC, spiritual gifts): where results are sent so the
// right people follow up in Planning Center. Paste the web app URL of the
// "RLC Planning Center Bridge" Apps Script here (it ends in /exec).
// See "docs/Planning Center Workflows Setup.md". Leave it blank and the tools still
// work exactly as before (results emailed and saved to their Google Sheets);
// nothing goes to Planning Center.
window.RLC_PCO_ENDPOINT = "https://script.google.com/macros/s/AKfycbxQKci-Mya_3QLMj-GRTXz1_7Hq7wvPiHbT2kshmSPZtIUK7upUpo9moj4Bg4gwM_EBGQ/exec";

// "Connect with a team member" on the results: who the pre-filled email goes to.
// It opens the person's own email app, so it works even if the automatic
// notifications don't. Same people as the Planning Center routes. Each address
// is written as ["name", "domain"] so robots reading the page can't collect it.
(function () {
  var BRANDON = ["brandoncannonrlc", "gmail.com"], WHITNEY = ["whitneysloanrlc", "gmail.com"],
      AUTUMN = ["autumncannonrlc", "gmail.com"], BRITTONY = ["brittonytodd518", "gmail.com"];
  var TEAM = [BRANDON, WHITNEY, AUTUMN];
  var LISTS = {
    baptism: [WHITNEY, AUTUMN],
    lifegroup: [WHITNEY, AUTUMN, BRITTONY],
    _default: TEAM // every other next step, and How You Can Make A Difference
  };
  window.RLC_CONNECT_TO = function (key) {
    return (LISTS[key] || LISTS._default).map(function (a) { return a[0] + "@" + a[1]; }).join(",");
  };
})();
