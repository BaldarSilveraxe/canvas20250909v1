import Konva from 'https://esm.sh/konva@9';
import addGridGroup from './features/board/grid.js';

const DEFAULT_CONFIG = {
    viewport: {
        /* stage will match the HTML viewport (container) */
    },
    world: {
        width: 6000,
        height: 6000
    },
    background: {
        fill: '#D2D2D2'
    },
    grid: {
        minorMin: 50,
        minor: 100,
        major: 5,
        minorColor: '#ff0000',
        majorColor: '#ff9955',
        visible: true
    },
    zoom: {
        hardMin: 0.10,
        max: 5.0,
        wheelSens: 580,
        animMs: 160,
        btnStepPct: 10,
        btnMaxBelowMaxPct: 10
    },
    center: {
        duration: 0.35,
        easing: Konva.Easings.EaseInOut
    },
    pan: {
        animMs: 220
    }
};

const board = (() => {

    let hovering = false;
    let centerTween = null;

    let config = {
        world: {
            w: DEFAULT_CONFIG.world.width,
            h: DEFAULT_CONFIG.world.height
        },
        background: {
            fill: DEFAULT_CONFIG.background.fill
        },
        grid: {
            minorMin: DEFAULT_CONFIG.grid.minorMin,
            minor: DEFAULT_CONFIG.grid.minor,
            major: DEFAULT_CONFIG.grid.major,
            minorColor: DEFAULT_CONFIG.grid.minorColor,
            majorColor: DEFAULT_CONFIG.grid.majorColor,
            visible: DEFAULT_CONFIG.grid.visible
        },
        zoom: {
            hardMin: DEFAULT_CONFIG.zoom.hardMin,
            max: DEFAULT_CONFIG.zoom.max,
            wheelSens: DEFAULT_CONFIG.zoom.wheelSens,
            animMs: DEFAULT_CONFIG.zoom.animMs,
            btnStepPct: DEFAULT_CONFIG.zoom.btnStepPct,
            btnMaxBelowMaxPct: DEFAULT_CONFIG.zoom.btnMaxBelowMaxPct
        },
        center: {
            duration: DEFAULT_CONFIG.center.duration,
            easing: Konva.Easings[DEFAULT_CONFIG.center.easing]
        }
    };

    const clamp = (args) => Math.max(args.low, Math.min(args.high, args.value));

    const clampPosForScale = (args) => {
        let currWidth = config.world.w * args.scale,
            currHeight = config.world.h * args.scale,
            xLow = (currWidth > args.viewportWidth) ?
            (args.viewportWidth - currWidth) :
            (args.viewportWidth - currWidth) / 2,
            xHigh = (currWidth > args.viewportWidth) ?
            0 :
            (args.viewportWidth - currWidth) / 2,
            yLow = (currHeight > args.viewportHeight) ?
            (args.viewportHeight - currHeight) :
            (args.viewportHeight - currHeight) / 2,
            yHigh = (currHeight > args.viewportHeight) ?
            0 :
            (args.viewportHeight - currHeight) / 2;

        return {
            x: clamp({
                value: args.xValue,
                low: xLow,
                high: xHigh
            }),
            y: clamp({
                value: args.yValue,
                low: yLow,
                high: yHigh
            }),
        };
    };

    const makeLayer = (props = {}) => {
        if (!props.id) throw new Error('makeLayer: "id" is required');
        return new Konva.Layer(props);
    };

    const create = (kCanvas) => {

        // Stage == HTML viewport (container) size
        const kCanvasContainer = (typeof kCanvas === 'string') ?
            document.getElementById(kCanvas) :
            kCanvas;

        if (!kCanvasContainer) {
            throw new Error('board.create: container not found');
        }

        const stage = new Konva.Stage({
            container: kCanvasContainer,
            width: kCanvasContainer.clientWidth,
            height: kCanvasContainer.clientHeight,
        });

        // ----- Layers -----
        const world_layer = makeLayer({
            id: 'world_layer',
            name: 'world_layer'
        });
        const items_layer = makeLayer({
            id: 'items_layer',
            name: 'items_layer'
        });
        const overlay_layer = makeLayer({
            id: 'overlay_layer',
            name: 'overlay_layer'
        });


        // ----- Groups that receive the "camera" -----
        const world_group = new Konva.Group({
            id: 'world_group',
            name: 'world_group'
        });
        const items_group = new Konva.Group({
            id: 'items_group',
            name: 'items_group'
        });
        const overlay_group = new Konva.Group({
            id: 'overlay_group',
            name: 'overlay_group'
        });

        world_layer.add(world_group);
        items_layer.add(items_group);

        // ----- Background rect (click+drag to pan) -----
        const world_rect = new Konva.Rect({
            x: 0,
            y: 0,
            width: config.world.w,
            height: config.world.h,
            fill: config.background.fill,
            listening: true
        });
        world_group.add(world_rect);

        // ----- Grid (inside world so it pans) -----
        const grid_group = addGridGroup(world_group, {
            minor: Math.max(config.grid.minor, config.grid.minorMin),
            major: config.grid.major,
            minorColor: config.grid.minorColor,
            majorColor: config.grid.majorColor,
            width: config.world.w,
            height: config.world.h,
        });
        grid_group.moveToTop();

        // ----- Example item: red box (lives in items layer, but follows camera) -----
        const redBox = new Konva.Rect({
            x: 3000,
            y: 3000,
            width: 200,
            height: 120,
            fill: 'red',
            name: 'item'
        });
        items_group.add(redBox);

        // Zoom In Button
        const zoomInCircle = new Konva.Circle({
            radius: 15,
            x: 20,
            y: 20,
            fill: '#FFFFFF',
            stroke: '#000000',
            strokeWidth: 1,
        });
        const zoomInText = new Konva.Text({
            text: '+',
            fontSize: 24,
            fontStyle: 'bold',
            fill: '#000000',
            align: 'center',
            verticalAlign: 'middle',
            width: 30,
            height: 30,
            x: 5,
            y: 5,
            listening: false, // ensures click is on circle
        });

        // Zoom Out Button
        const zoomOutCircle = new Konva.Circle({
            radius: 15,
            x: 20,
            y: 120,
            fill: '#FFFFFF',
            stroke: '#000000',
            strokeWidth: 1,
        });
        const zoomOutText = new Konva.Text({
            text: '-',
            fontSize: 24,
            fontStyle: 'bold',
            fill: '#000000',
            align: 'center',
            verticalAlign: 'middle',
            width: 30,
            height: 30,
            x: 5,
            y: 105,
            listening: false, // ensures click is on circle
        });




        overlay_group.add(zoomInCircle, zoomInText, zoomOutCircle, zoomOutText);
        overlay_layer.add(overlay_group);

        // ------- Overlay: Slider (fixed to screen, independent of camera) -------
        const SLIDER_WIDTH = 200;
        const SLIDER_Y = 12; // local Y inside slider group
        const HANDLE_RADIUS = 10;
        const TRACK_START = HANDLE_RADIUS;
        const TRACK_END = SLIDER_WIDTH - HANDLE_RADIUS;

        const slider_group = new Konva.Group({
            x: 60,
            y: 20,
            name: 'zoom_slider'
        });

        // draw the track as two lines (red: left/filled; blue: right/remaining)
        const redLine = new Konva.Line({
            points: [TRACK_START, SLIDER_Y, TRACK_START, SLIDER_Y],
            stroke: 'red',
            strokeWidth: 2,
            lineCap: 'round'
        });
        const blueLine = new Konva.Line({
            points: [TRACK_START, SLIDER_Y, TRACK_END, SLIDER_Y],
            stroke: 'blue',
            strokeWidth: 2,
            lineCap: 'round'
        });

        const handle = new Konva.Circle({
            x: TRACK_START,
            y: SLIDER_Y,
            radius: HANDLE_RADIUS,
            fill: '#fff',
            stroke: '#666',
            strokeWidth: 1,
            draggable: true
        });

        // clamp dragging within [TRACK_START, TRACK_END] in slider_group space
        handle.dragBoundFunc((pos) => {
            // pos is ABSOLUTE; convert to slider_group local space
            const local = toLocal(slider_group, pos);
            const clampedLocalX = clamp({
                value: local.x,
                low: TRACK_START,
                high: TRACK_END
            });
            const clampedLocal = {
                x: clampedLocalX,
                y: SLIDER_Y
            }; // fixed local y
            // convert back to ABSOLUTE (required return for dragBoundFunc)
            return toAbsolute(slider_group, clampedLocal);
        });

        const toLocal = (node, absPt) => {
            const tr = node.getAbsoluteTransform().copy();
            tr.invert();
            return tr.point(absPt);
        };
        const toAbsolute = (node, localPt) => {
            const tr = node.getAbsoluteTransform();
            return tr.point(localPt);
        };

        const updateSliderLines = (x) => {
            redLine.points([TRACK_START, SLIDER_Y, x, SLIDER_Y]);
            blueLine.points([x, SLIDER_Y, TRACK_END, SLIDER_Y]);
        };

        const updateSliderFromScale = () => {
            const t = tFromScale(camera.scale);
            const x = xFromT(t);
            handle.x(x);
            updateSliderLines(x);
            pctLabel.text(`${Math.round(t * 100)}%`); // optional
            overlay_layer.batchDraw();
        };
        const pctLabel = new Konva.Text({
            x: TRACK_END + 12,
            y: SLIDER_Y - 8,
            text: '',
            fontSize: 12,
            fill: '#333',
            listening: false
        });
        slider_group.add(pctLabel)


        // initial draw
        updateSliderLines(handle.x());

        slider_group.add(redLine, blueLine, handle);
        overlay_group.add(slider_group);



        overlay_layer.add(overlay_group);




        // Add layers to stage (order defines z)
        stage.add(world_layer);
        stage.add(items_layer); // items above world
        stage.add(overlay_layer);
        overlay_layer.moveToTop();

        // ----- Camera state & helpers -----
        const camera = {
            x: 0,
            y: 0,
            scale: 1
        };

        const applyCamera = () => {
            //let clamped = clampPosForScale(stage.width(), stage.height(), camera.scale, camera.x, camera.y);
            let clamped = clampPosForScale({
                viewportWidth: stage.width(),
                viewportHeight: stage.height(),
                scale: camera.scale,
                xValue: camera.x,
                yValue: camera.y
            });
            camera.x = clamped.x;
            camera.y = clamped.y;
            world_group.position(clamped);
            items_group.position(clamped);
            world_group.scale({
                x: camera.scale,
                y: camera.scale
            });
            items_group.scale({
                x: camera.scale,
                y: camera.scale
            });
            world_layer.batchDraw();
            items_layer.batchDraw();
            updateSliderFromScale();
        };

        const centerWorld = () => {
            camera.x = (stage.width() - config.world.w * camera.scale) / 2;
            camera.y = (stage.height() - config.world.h * camera.scale) / 2;
            applyCamera();
        };

        // pick any Konva easing you like
        const centerWorldAnimated = () => {
            let targetX = (stage.width() - config.world.w * camera.scale) / 2,
                targetY = (stage.height() - config.world.h * camera.scale) / 2;

            // cancel a previous tween if it’s still running
            if (centerTween) {
                centerTween.destroy();
                centerTween = null;
            }

            centerTween = new Konva.Tween({
                node: world_group,
                x: targetX,
                y: targetY,
                duration: config.center.duration,
                easing: Konva.Easings[config.center.easing],
                onUpdate: () => {
                    // keep items in lockstep while animating
                    const p = world_group.position();
                    items_group.position(p);
                    world_layer.batchDraw();
                    items_layer.batchDraw();
                },
                onFinish: () => {
                    // persist camera to the final position and re-apply to keep things tidy
                    const p = world_group.position();
                    camera.x = p.x;
                    camera.y = p.y;
                    applyCamera();
                    centerTween = null;
                },
            });

            centerTween.play();
        };

        // ----- Grid visibility helpers -----
        const setGridVisible = (visible) => {
            const v = Boolean(visible);
            if (grid_group.visible() !== v) {
                grid_group.visible(v);
                grid_group.getLayer().batchDraw();
            }
        };

        const toggleGrid = () => setGridVisible(!grid_group.visible());

        // ----- LEFT-CLICK PAN on background only (mirror to items) -----
        const setCursor = (c) => {
            stage.container().style.cursor = c;
        };

        world_rect.on('mouseenter', () => setCursor('grab'));
        world_rect.on('mouseleave', () => setCursor('default'));

        world_rect.on('mousedown touchstart', (e) => {
            const ev = e.evt || {};
            if (ev.type === 'mousedown' && (ev.button ?? 0) !== 0) return; // left only
            world_group.draggable(true);
            setCursor('grabbing');
            world_group.startDrag(e);
            ev.preventDefault?.();
        });

        // Keep items_world in sync while dragging the world
        world_group.on('dragmove', () => {
            const p = world_group.position();
            items_group.position(p);
            items_layer.batchDraw();
        });

        world_group.dragBoundFunc((pos) => {
            return clampPosForScale({
                viewportWidth: stage.width(),
                viewportHeight: stage.height(),
                scale: camera.scale,
                xValue: pos.x,
                yValue: pos.y
            });
        });

        stage.on('mouseup touchend contentMouseup contentTouchend dragend', () => {
            if (world_group.draggable()) {
                world_group.draggable(false);
                setCursor('grab');
                // persist camera after drag finishes
                const p = world_group.position();
                camera.x = p.x;
                camera.y = p.y;
                applyCamera();
            }
        });

        // ----- Alt + Wheel Zoom (zoom at mouse pointer) -----
        const wheelAltZoom = (arg) => {
            const {
                hardMin,
                max,
                wheelSens,
                W,
                H,
                ev,
                pointer,
                camera,
                stage,
                clamp,
                applyCamera
            } = arg,
            base = 1 + (1 / wheelSens),
                scaleBy = Math.pow(base, -ev.deltaY),
                oldScale = camera.scale,
                minToCover = Math.max(stage.width() / W, stage.height() / H),
                dynamicMin = Math.max(hardMin, Math.min(1, minToCover)),
                EPS = 1e-6,
                worldPt = {
                    x: null,
                    y: null
                };

            let nextScale = clamp({
                low: (oldScale * scaleBy),
                high: dynamicMin,
                value: max
            });

            if (nextScale - dynamicMin <= EPS) {
                camera.scale = dynamicMin;
                // center (no pointer anchoring when content is smaller/equal to viewport)
                camera.x = (stage.width() - W * camera.scale) / 2;
                camera.y = (stage.height() - H * camera.scale) / 2;
                applyCamera();
                return;
            }

            worldPt.x = (pointer.x - camera.x) / oldScale;
            worldPt.y = (pointer.y - camera.y) / oldScale;

            camera.scale = nextScale;
            camera.x = pointer.x - worldPt.x * camera.scale;
            camera.y = pointer.y - worldPt.y * camera.scale;

            applyCamera();

        };


        // ----- Alt + Wheel Zoom (zoom at mouse pointer) -----
        stage.on('wheel', (e) => {
            const ev = e.evt;
            if (!ev?.altKey) return;
            ev.preventDefault?.();

            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            wheelAltZoom({
                hardMin: config.zoom.hardMin,
                max: config.zoom.max,
                wheelSens: config.zoom.wheelSens,
                W: config.world.w,
                H: config.world.h,
                pointer: pointer,
                ev: ev,
                camera: camera, // You need to pass these variables
                stage: stage,
                clamp: clamp,
                applyCamera: applyCamera,
            });


        });


        const fitMinScale = () => {
            const {
                hardMin,
                max
            } = config.zoom;
            const W = config.world.w,
                H = config.world.h;
            const minToCover = Math.max(stage.width() / W, stage.height() / H);
            // never force >1 when fitting; respect hardMin; don't exceed max here
            return clamp({
                value: Math.min(1, minToCover),
                low: hardMin,
                high: max
            });
        };

        const zoomAtPoint = (targetScale, anchorClientPt) => {
            const EPS = 1e-6;
            const dynamicMin = fitMinScale();
            const {
                max
            } = config.zoom;

            // Clamp target scale
            const nextScale = clamp({
                value: targetScale,
                low: dynamicMin,
                high: max
            });

            if (nextScale - dynamicMin <= EPS) {
                // Snap to centered fit
                camera.scale = dynamicMin;
                camera.x = (stage.width() - config.world.w * camera.scale) / 2;
                camera.y = (stage.height() - config.world.h * camera.scale) / 2;
                applyCamera();
                return;
            }

            // Pointer-anchored zoom
            const oldScale = camera.scale;
            const worldPt = {
                x: (anchorClientPt.x - camera.x) / oldScale,
                y: (anchorClientPt.y - camera.y) / oldScale,
            };
            camera.scale = nextScale;
            camera.x = anchorClientPt.x - worldPt.x * camera.scale;
            camera.y = anchorClientPt.y - worldPt.y * camera.scale;
            applyCamera();
        };

        // ----- Zoom buttons: ±10% around viewport center (with same rules as wheel) -----
        const centerPt = () => ({
            x: stage.width() / 2,
            y: stage.height() / 2
        });
        const ZOOM_STEP = 1.10; // 10%

        // --- helpers (put near your other slider/zoom helpers)
        const clamp01 = v => Math.max(0, Math.min(1, v));
        const getScaleRange = () => {
            const min = fitMinScale(); // dynamic floor (fit-to-viewport)
            const max = config.zoom.max;
            return {
                min,
                max
            };
        };
        const tFromScale = (s) => {
            const {
                min,
                max
            } = getScaleRange();
            const span = Math.max(1e-6, max - min);
            return clamp01((s - min) / span); // normalized [0..1]
        };
        const scaleFromT = (t) => {
            const {
                min,
                max
            } = getScaleRange();
            return min + clamp01(t) * (max - min);
        };

        // directional 5% buckets over the normalized range
        const nextBucketUp = (t, stepPct = 5) => {
            const step = stepPct / 100;
            const EPS = 1e-9; // bias upward
            const idx = Math.floor((t + EPS) / step); // treat exact bucket as "next"
            return clamp01((idx + 1) * step);
        };
        const prevBucketDown = (t, stepPct = 5) => {
            const step = stepPct / 100;
            const EPS = 1e-9; // bias downward
            const idx = Math.ceil((t - EPS) / step); // treat exact bucket as "prev"
            return clamp01((idx - 1) * step);
        };
        //const centerPt = () => ({ x: stage.width() / 2, y: stage.height() / 2 });

        zoomInCircle.on('click tap', () => {
            const tNow = tFromScale(camera.scale);
            const tNext = nextBucketUp(tNow, 5); // 6% -> 10%
            const target = scaleFromT(tNext);
            zoomAtPoint(target, centerPt());
        });

        zoomOutCircle.on('click tap', () => {
            const tNow = tFromScale(camera.scale);
            const tPrev = prevBucketDown(tNow, 5); // 6% -> 5%
            const target = scaleFromT(tPrev);
            zoomAtPoint(target, centerPt());
        });


        // --- slider/scale mapping helpers ---
        //const clamp01 = v => Math.max(0, Math.min(1, v));

        // dynamic scale range: [fitMinScale(), config.zoom.max]
        //const getScaleRange = () => {
        //  const min = fitMinScale();           // current fit-to-viewport floor
        //  const max = config.zoom.max;
        //  return { min, max };
        //};

        // scale -> normalized slider t in [0..1]
        //const tFromScale = (s) => {
        //  const { min, max } = getScaleRange();
        //  const span = Math.max(1e-6, max - min);
        //  return clamp01((s - min) / span);
        //};

        // normalized t -> scale
        //const scaleFromT = (t) => {
        //  const { min, max } = getScaleRange();
        //  return min + clamp01(t) * (max - min);
        //};
        //
        // map t <-> handle.x (track is [TRACK_START..TRACK_END] in local coords)
        const xFromT = (t) => TRACK_START + clamp01(t) * (TRACK_END - TRACK_START);
        const tFromX = (x) => clamp01((x - TRACK_START) / (TRACK_END - TRACK_START));




        handle.on('dragmove', () => {
            // handle.x() is already local to slider_group
            const t = tFromX(handle.x());
            const targetScale = scaleFromT(t);
            updateSliderLines(handle.x());
            pctLabel.text(`${Math.round(t * 100)}%`); // optional

            // Zoom anchored at viewport center so it feels natural
            zoomAtPoint(targetScale, {
                x: stage.width() / 2,
                y: stage.height() / 2
            });
        });
        handle.on('mousedown', () => {
            stage.container().style.cursor = 'ew-resize'
        });
        handle.on('dragend', () => {
            stage.container().style.cursor = ''
        });

        // ----- Hotkeys scoped to the canvas element -----
        kCanvasContainer.tabIndex = 0;
        kCanvasContainer.style.outline = 'none';
        kCanvasContainer.addEventListener('pointerdown', () => kCanvasContainer.focus());
        kCanvasContainer.addEventListener('mousedown', () => kCanvasContainer.focus());
        kCanvasContainer.addEventListener('pointerenter', () => {
            hovering = true;
        });
        kCanvasContainer.addEventListener('pointerleave', () => {
            hovering = false;
        });

        window.addEventListener('keydown', (e) => {
            if (!hovering) return; // only when cursor is over the canvas
            const key = e.key.toLowerCase();
            if (key === 'g') toggleGrid();
            if (key === 'c') centerWorldAnimated();
        });

        // Initial state
        setGridVisible(config.grid.visible);
        centerWorld();
        stage.draw();

        // External API
        return {
            stage,
            layers: {
                world: world_layer,
                items: items_layer
            },
            groups: {
                world: world_group,
                items: items_group,
                grid_group
            },
            camera,
            centerWorld,
            setGridVisible,
            toggleGrid
        };
    };

    return {
        create
    };
})();


export {
    board
};
