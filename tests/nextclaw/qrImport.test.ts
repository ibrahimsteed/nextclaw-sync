/**
 * 二维码 payload 解析。最要紧的两条：密码含 `:` 时不能截断；
 * 任何畸形输入都返回 null 而不是抛错或填进半截凭证。
 */
import { strict as assert } from "assert";
import { parseQrPayload } from "../../src/nextclaw/qrImport";

describe("nextclaw/qrImport", () => {
  describe("parseQrPayload", () => {
    it("正常 payload", () => {
      assert.deepEqual(parseQrPayload("nextclaw-sync:v1:s10012:app-pass-123"), {
        username: "s10012",
        password: "app-pass-123",
      });
    });

    it("密码含冒号时其余段整体为密码", () => {
      assert.deepEqual(parseQrPayload("nextclaw-sync:v1:s10012:ab:cd:ef"), {
        username: "s10012",
        password: "ab:cd:ef",
      });
    });

    it("首尾空白被去掉", () => {
      assert.deepEqual(
        parseQrPayload("  nextclaw-sync:v1: s10012 : app-pass-123  "),
        { username: "s10012", password: "app-pass-123" }
      );
    });

    it("错前缀拒绝", () => {
      assert.equal(parseQrPayload("other-sync:v1:s10012:pw"), null);
    });

    it("错版本拒绝", () => {
      assert.equal(parseQrPayload("nextclaw-sync:v2:s10012:pw"), null);
    });

    it("段数不足拒绝", () => {
      assert.equal(parseQrPayload("nextclaw-sync:v1:s10012"), null);
      assert.equal(parseQrPayload("nextclaw-sync:v1"), null);
      assert.equal(parseQrPayload(""), null);
    });

    it("空用户名拒绝", () => {
      assert.equal(parseQrPayload("nextclaw-sync:v1::pw"), null);
      assert.equal(parseQrPayload("nextclaw-sync:v1:   :pw"), null);
    });

    it("空密码拒绝", () => {
      assert.equal(parseQrPayload("nextclaw-sync:v1:s10012:"), null);
      assert.equal(parseQrPayload("nextclaw-sync:v1:s10012:   "), null);
    });

    it("控制字符拒绝", () => {
      assert.equal(parseQrPayload("nextclaw-sync:v1:s10012:pw\u0000x"), null);
      assert.equal(parseQrPayload("nextclaw-sync:v1:s10\u001f012:pw"), null);
      assert.equal(parseQrPayload("nextclaw-sync:v1:s10012:pw\u007fx"), null);
    });
  });
});
