// Sends a Next Steps result to the Planning Center bridge (an Apps Script), which
// finds or creates the person in Planning Center People and adds them to the
// right workflow. Fire-and-forget: the person never waits on it or sees an error.
(function () {
  window.rlcPCO = function (payload) {
    var url = window.RLC_PCO_ENDPOINT;
    if (!url || !payload || !payload.email) return;
    payload.page = location.href;
    try {
      fetch(url, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      }).catch(function () {});
    } catch (e) {}
  };
})();
