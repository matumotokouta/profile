// Matter.jsの物理エンジンと、描画・実行に必要な機能を用意する
const { Engine, Render, Runner, Bodies, Composite, Events } = Matter;
const engine = Engine.create();
engine.gravity.y = 0.2;
const render = Render.create({
    element: document.querySelector('#stage'),
    engine,
    options: {
        width: 600,
        height: 600,
        wireframes: false,
        background: '#18243a'
    }
});

// 固定された長方形の壁を作る
const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, {
    isStatic: true,
    render: { fillStyle: '#7185a7' }
});

// 左右の壁と床を物理エンジンに追加する
Composite.add(engine.world, [
    wall(5, 300, 10, 600),
    wall(595, 300, 10, 600),
    wall(300, 590, 600, 20)
]);

// 6行×7列のピンを、行ごとにずらして配置する
for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 7; col++) {
        // 偶数行と奇数行で横位置をずらす
        const x = 60 + col * 70 + (row % 2) * 35;
        const y = 120 + row * 60;
        const pin = Bodies.circle(x, y, 8, {
            isStatic: true,
            render: { fillStyle: '#55d6be' }
        });
        Composite.add(engine.world, pin);
    }
}

// 落下中のボールと画面上の操作要素を管理する
let ball = null;
const drop = document.querySelector('#drop');
const position = document.querySelector('#position');
const message = document.querySelector('#message');

// ボタンを押した位置からボールを落とす
drop.addEventListener('click', () => {
    // ボールが落下中なら、次のボールは追加しない
    if (ball) return;

    const x = Number(position.value);
    ball = Bodies.circle(x, 35, 12, {
        restitution: 0.9,
        friction: 0.02,
        render: { fillStyle: '#ffd166' }
    });
    Composite.add(engine.world, ball);
    drop.disabled = true;
    message.textContent = '落下中…';
});

// 物理演算の更新後、ボールが床付近に到達したか確認する
Events.on(engine, 'afterUpdate', () => {
    if (!ball || ball.position.y < 550) return;

    Composite.remove(engine.world, ball);
    ball = null;
    drop.disabled = false;
    message.textContent = '到着！ 次のボールを落とそう。';
});

// リセットボタンでボールとメッセージを初期状態に戻す
document.querySelector('#reset').addEventListener('click', () => {
    if (ball) Composite.remove(engine.world, ball);
    ball = null;
    drop.disabled = false;
    message.textContent = '';
});

// シミュレーションの描画と物理演算を開始する
Render.run(render);
Runner.run(Runner.create(), engine);
