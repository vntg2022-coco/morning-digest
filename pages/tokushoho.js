// 特定商取引法に基づく表記 (Japanese Specified Commercial Transactions Act disclosure).
// Operator details come from lib/site-info.mjs.

import LegalLayout from '../components/LegalLayout'
import { PRICES, SITE_INFO } from '../lib/site-info.mjs'

export default function Tokushoho() {
  const s = SITE_INFO
  return (
    <LegalLayout title="特定商取引法に基づく表記" updated={s.updated} lang="ja">
      <table>
        <tbody>
          <tr><th>販売事業者</th><td>{s.operator}</td></tr>
          <tr><th>運営責任者</th><td>{s.representative}</td></tr>
          <tr><th>所在地</th><td>{s.address}</td></tr>
          <tr><th>電話番号</th><td>{s.phone}</td></tr>
          <tr><th>メールアドレス</th><td>{s.email}</td></tr>
          <tr><th>URL</th><td>{s.url}</td></tr>
          <tr>
            <th>販売価格</th>
            <td>
              スタンダードプラン: 月額 {PRICES.standard}(米ドル)<br />
              プレミアムプラン: 月額 {PRICES.premium}(米ドル)<br />
              言語の追加: 1言語につき {PRICES.addOn}(米ドル・買い切り)
            </td>
          </tr>
          <tr><th>商品代金以外の必要料金</th><td>インターネット接続に必要な通信料は、お客様のご負担となります。</td></tr>
          <tr><th>支払方法</th><td>クレジットカード(決済代行: Stripe)</td></tr>
          <tr>
            <th>支払時期</th>
            <td>
              初回は{PRICES.trialDays}日間の無料トライアルです。トライアル終了後、選択したプランの料金が課金され、以降は毎月、同じ日に自動更新されます。言語の追加は、購入時に1回のみ課金されます。
            </td>
          </tr>
          <tr><th>サービスの提供時期</th><td>お申し込み(カード登録)の完了後、すぐにご利用いただけます。</td></tr>
          <tr>
            <th>解約・キャンセル</th>
            <td>
              ログイン後の「Plan」ページから、いつでも解約できます。解約は、現在の請求期間の終了時に有効となり、次回の更新から課金されません。無料トライアル中に解約した場合は、課金されません。
            </td>
          </tr>
          <tr>
            <th>返金について</th>
            <td>
              デジタルサービスの性質上、お支払い済みの料金は、法令で定める場合を除き、返金いたしません。
            </td>
          </tr>
          <tr><th>動作環境</th><td>最新版の主要ブラウザ(Chrome、Safari、Edge、Firefox)</td></tr>
        </tbody>
      </table>
      <p style={{ marginTop: 20 }}>
        掲載内容に関するお問い合わせは、上記のメールアドレスまでご連絡ください。
      </p>
    </LegalLayout>
  )
}
