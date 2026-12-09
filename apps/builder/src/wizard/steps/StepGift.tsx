import { useId, useMemo, useState } from 'react';
import { buildVietQrImageUrl, INVITATION_LIMITS, VIETQR_BANKS, type BankAccount, type VietQrBank } from '@wedding/shared';
import { Field, TextField } from '../../components/ui';
import { digitsOnly, matchesSearch, toAccountName } from '../../lib/text';
import { useWizard } from '../context';
import type { Who } from '../state';

function BankPicker({ value, onChange }: { value: string; onChange(b: VietQrBank): void }) {
  const id = useId();
  const current = VIETQR_BANKS.find((b) => b.bin === value);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Ưu tiên khớp đúng tên ngắn, rồi bắt đầu bằng, rồi chứa (gõ "mb" ra MB trước Vietcombank).
    const score = (b: VietQrBank) => {
      const s = b.shortName.toLowerCase();
      return s === q ? 0 : s.startsWith(q) ? 1 : 2;
    };
    return VIETQR_BANKS.filter((b) => matchesSearch(`${b.shortName} ${b.name} ${b.bin}`, query))
      .map((b, i) => ({ b, i }))
      .sort((x, y) => score(x.b) - score(y.b) || x.i - y.i)
      .map((x) => x.b)
      .slice(0, 60);
  }, [query]);
  return (
    <Field label="Ngân hàng" required htmlFor={id}>
      <div className="combo">
        <input
          id={id}
          className="input"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={current ? `${current.shortName} – ${current.name}` : 'Gõ để tìm: Vietcombank, MB, Techcombank…'}
          value={open ? query : current ? current.shortName : ''}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && list[0]) {
              e.preventDefault();
              onChange(list[0]);
              setOpen(false);
              (e.target as HTMLInputElement).blur();
            } else if (e.key === 'Escape') setOpen(false);
          }}
        />
        {open && (
          <ul className="combo-list" id={`${id}-list`} role="listbox">
            {list.length === 0 && <li className="combo-empty">Không tìm thấy ngân hàng</li>}
            {list.map((b) => (
              <li
                key={b.bin}
                role="option"
                aria-selected={b.bin === value}
                className={b.bin === value ? 'is-active' : ''}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(b);
                  setOpen(false);
                }}
              >
                <b>{b.shortName}</b>
                <span className="muted small">{b.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Field>
  );
}

function AccountCard({ who, title }: { who: Who; title: string }) {
  const { state, dispatch } = useWizard();
  const acc = state.data.gift[who];
  const holder = state.data.couple[who].fullName;
  const set = (patch: Partial<BankAccount>) =>
    dispatch({
      type: 'setGift',
      who,
      account: { bankBin: '', bankName: '', accountNumber: '', accountName: '', ...acc, ...patch },
    });

  if (!acc) {
    return (
      <section className="card card-dashed">
        <h2 className="card-title">{title}</h2>
        <p className="muted small">Chưa thêm tài khoản nhận mừng cưới.</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ accountName: toAccountName(holder) })}>
          + Thêm tài khoản
        </button>
      </section>
    );
  }
  const numberOk = acc.accountNumber.length >= 4 && acc.accountNumber.length <= 19;
  const ready = /^\d{6}$/.test(acc.bankBin) && numberOk;
  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">{title}</h2>
        <button type="button" className="link-btn small" onClick={() => dispatch({ type: 'setGift', who, account: undefined })}>
          Bỏ tài khoản này
        </button>
      </div>
      <div className="gift-grid">
        <div>
          <BankPicker value={acc.bankBin} onChange={(b) => set({ bankBin: b.bin, bankName: b.shortName })} />
          <TextField
            label="Số tài khoản"
            required
            inputMode="numeric"
            autoComplete="off"
            value={acc.accountNumber}
            onChange={(v) => set({ accountNumber: digitsOnly(v).slice(0, 19) })}
            error={acc.accountNumber && !numberOk ? 'Số tài khoản dài 4–19 chữ số' : null}
          />
          <TextField
            label="Tên chủ tài khoản"
            required
            autoComplete="off"
            value={acc.accountName}
            maxLength={INVITATION_LIMITS.accountName}
            onChange={(v) => set({ accountName: toAccountName(v) })}
            hint="Tự chuyển thành IN HOA không dấu, như trên app ngân hàng."
          />
        </div>
        <div className="qr-preview">
          {ready ? (
            <img
              src={buildVietQrImageUrl(acc)}
              alt={`Mã QR chuyển khoản ${acc.bankName} ${acc.accountNumber}`}
              width={180}
              height={220}
              loading="lazy"
            />
          ) : (
            <div className="qr-placeholder">Mã QR sẽ hiện ở đây khi chọn ngân hàng và nhập số tài khoản</div>
          )}
        </div>
      </div>
    </section>
  );
}

export function StepGift() {
  return (
    <div className="stack">
      <p className="muted">
        Mã QR VietQR được <b>tạo tự động</b> từ số tài khoản bạn nhập – khách quét bằng mọi app ngân hàng. Để chống giả mạo,
        Song Hỷ không nhận ảnh QR tải lên. Hãy kiểm tra kỹ số tài khoản trước khi gửi thiệp.
      </p>
      <AccountCard who="groom" title="Tài khoản chú rể" />
      <AccountCard who="bride" title="Tài khoản cô dâu" />
      <p className="muted small">Không muốn nhận mừng cưới online? Bỏ qua bước này – khối mừng cưới sẽ không hiện trên thiệp.</p>
    </div>
  );
}
