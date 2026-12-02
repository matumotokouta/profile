# AIジェスチャー認識

カメラ映像から手のジェスチャーを認識して表示するアプリです。

## JavaScriptの条件判定でCSSの色を変える

JavaScriptで要素を取得し、条件に応じてCSSクラスを付けたり外したりします。色などの見た目はCSSに書いておくと、表示内容とデザインを分けて管理できます。

このアプリでは、認識結果を表示する要素は`index.html`の`id="result"`です。

### 1. CSSに色を定義する

`style.css`に、条件ごとのクラスを追加します。

```css
#result.is-victory {
    color: #e91e63;
}

#result.is-open-palm {
    color: #2e7d32;
}
```

既存の`#result`の基本色は、どちらのクラスも付いていないときに使われます。

### 2. JavaScriptで条件に応じてクラスを切り替える

`script.js`のジェスチャー認識部分で、認識したジェスチャーに応じてクラスを設定します。

```js
if (hand) {
    const gesture = hand.categoryName;

    // 前の認識結果の色をリセット
    result.classList.remove("is-victory", "is-open-palm");

    if (gesture === "Victory") {
        result.textContent = "チョキ";
        result.classList.add("is-victory");
    } else if (gesture === "Open_Palm") {
        result.textContent = "パー";
        result.classList.add("is-open-palm");
    } else {
        result.textContent = gesture;
    }

    score.textContent = Math.round(hand.score * 100) + "%";
} else {
    result.textContent = "未認識";
    result.classList.remove("is-victory", "is-open-palm");
    score.textContent = "";
}
```

`classList.add()`でクラスを付け、`classList.remove()`で外します。条件が変わったときやジェスチャーが認識されなかったときに古いクラスを外すと、前の色が残りません。

### 色だけを直接変える方法

一度だけ色を変える簡単な例なら、要素の`style`を直接変更できます。

```js
if (gesture === "Victory") {
    result.style.color = "#e91e63";
} else {
    result.style.color = "#1565c0";
}
```

色以外の見た目も条件ごとに管理したい場合は、上の`classList`を使う方法がおすすめです。
