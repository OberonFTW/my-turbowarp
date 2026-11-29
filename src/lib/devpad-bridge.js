// DevPad <-> TurboWarp bridge. Put this in your fork (e.g. src/lib/devpad-bridge.js) and call installDevPadBridge(this.props.vm)
// once the GUI has its vm, for example in componentDidMount() of src/containers/gui.jsx.
export default function installDevPadBridge (vm) {
    if (window.parent === window || window.__devpadBridge) return;      // only when embedded
    window.__devpadBridge = true;
    let quiet = false;
    const post = (msg, transfer) => window.parent.postMessage(Object.assign({type: 'devpad-scratch'}, msg), '*', transfer || []);
    window.addEventListener('message', async e => {
        if (e.source !== window.parent) return;
        const d = e.data;
        if (!d || d.type !== 'devpad-scratch') return;
        if (d.cmd === 'hello') {
            post({event: 'ready'});
        } else if (d.cmd === 'load') {
            quiet = true;
            try { await vm.loadProject(d.data); } catch (err) { post({event: 'error', message: String(err && err.message || err)}); }
            setTimeout(() => { quiet = false; }, 600);
            post({event: 'loaded'});
        } else if (d.cmd === 'save') {
            try {
                const buf = await (await vm.saveProjectSb3()).arrayBuffer();
                post({event: 'project', data: buf}, [buf]);
            } catch (err) { post({event: 'error', message: String(err && err.message || err)}); }
        }
    });
    vm.on('PROJECT_CHANGED', () => { if (!quiet) post({event: 'changed'}); });
    post({event: 'ready'});
}
