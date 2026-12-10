import { INVITATION_LIMITS, isIsoDate, lunarTextFromIsoDate } from '@wedding/shared';
import { TextField } from '../../components/ui';
import { useWizard } from '../context';
import type { EditableData, PersonField, Who } from '../state';

/** Lỗi trường bắt buộc của bước 2 (2 họ tên + ngày cưới). */
export function coupleErrors(d: EditableData): Record<string, string> {
  const e: Record<string, string> = {};
  if (!d.couple.groom.fullName.trim()) e['groom.fullName'] = 'Nhập họ tên chú rể';
  if (!d.couple.bride.fullName.trim()) e['bride.fullName'] = 'Nhập họ tên cô dâu';
  if (!d.couple.weddingDate) e.weddingDate = 'Chọn ngày cưới';
  else if (!isIsoDate(d.couple.weddingDate.slice(0, 10))) e.weddingDate = 'Ngày cưới không hợp lệ';
  return e;
}

const L = INVITATION_LIMITS;

function PersonCard({ who, title, errors }: { who: Who; title: string; errors: Record<string, string> }) {
  const { state, dispatch } = useWizard();
  const p = state.data.couple[who];
  const set = (field: PersonField) => (value: string) => dispatch({ type: 'setPerson', who, field, value });
  const autoShort = p.fullName.trim().split(/\s+/).pop() ?? '';
  return (
    <fieldset className="card">
      <legend className="card-title">{title}</legend>
      <div className="grid-2">
        <TextField
          label="Họ và tên"
          required
          value={p.fullName}
          onChange={set('fullName')}
          maxLength={L.fullName}
          autoComplete="off"
          placeholder={who === 'groom' ? 'Trần Đức Minh' : 'Nguyễn Ngọc Lan'}
          error={errors[`${who}.fullName`]}
        />
        <TextField
          label="Tên gọi trên thiệp"
          value={p.shortName}
          onChange={set('shortName')}
          maxLength={L.shortName}
          placeholder={autoShort || (who === 'groom' ? 'Minh' : 'Lan')}
          hint="Để trống sẽ dùng tên cuối."
        />
        <TextField label="Họ tên bố" value={p.father ?? ''} onChange={set('father')} maxLength={L.parentName} hint="Không cần ghi “Ông”." />
        <TextField label="Họ tên mẹ" value={p.mother ?? ''} onChange={set('mother')} maxLength={L.parentName} hint="Không cần ghi “Bà”." />
      </div>
      <TextField
        label={who === 'groom' ? 'Địa chỉ nhà trai' : 'Địa chỉ nhà gái'}
        value={p.address ?? ''}
        onChange={set('address')}
        maxLength={L.address}
        placeholder="Số nhà, đường, phường/xã, tỉnh/thành"
      />
    </fieldset>
  );
}

export function StepCouple({ showErrors }: { showErrors: boolean }) {
  const { state, dispatch } = useWizard();
  const errors = showErrors ? coupleErrors(state.data) : {};
  const suggestion = lunarTextFromIsoDate(state.data.couple.weddingDate);
  const lunar = state.data.couple.lunarDate ?? '';
  return (
    <div className="stack">
      <PersonCard who="groom" title="Chú rể" errors={errors} />
      <PersonCard who="bride" title="Cô dâu" errors={errors} />
      <fieldset className="card">
        <legend className="card-title">Ngày cưới</legend>
        <div className="grid-2">
          <TextField
            label="Ngày dương lịch"
            type="date"
            required
            value={state.data.couple.weddingDate.slice(0, 10)}
            onChange={(v) => dispatch({ type: 'setCouple', field: 'weddingDate', value: v })}
            error={errors.weddingDate}
            min="2024-01-01"
            max="2035-12-31"
          />
          <TextField
            label="Ngày âm lịch"
            value={lunar}
            onChange={(v) => dispatch({ type: 'setCouple', field: 'lunarDate', value: v })}
            maxLength={L.lunarDate}
            placeholder={suggestion || '09 tháng Chạp năm Bính Ngọ'}
            hint={
              suggestion && lunar !== suggestion
                ? `Lịch tính được: ${suggestion}. Để trống sẽ dùng ngày này.`
                : 'Tự tính từ ngày dương lịch – bạn sửa được nếu cần.'
            }
          />
        </div>
      </fieldset>
    </div>
  );
}
