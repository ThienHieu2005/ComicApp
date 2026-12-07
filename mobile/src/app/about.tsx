import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronDown, ChevronRight } from 'lucide-react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { useColors } from '../lib/theme';

const sections = [
  {
    title: 'Giới thiệu',
    body: 'ComicApp là ứng dụng đọc tiểu thuyết và truyện tranh, được phát triển phục vụ học tập. Bạn có thể khám phá truyện, lưu giá sách, đánh dấu chương và tiếp tục đọc từ vị trí đã lưu.',
  },
  {
    title: 'Thông tin bản quyền',
    body: `Quyền đối với tác phẩm, bản dịch và hình ảnh thuộc về tác giả hoặc chủ sở hữu tương ứng. Thông tin nguồn và ghi công được cung cấp cùng nội dung khi có. Mục đích học tập không thay thế sự cho phép sử dụng tác phẩm.

Nếu cần phản ánh nội dung, hãy chuẩn bị tên truyện, chương, đường dẫn và thông tin chứng minh quyền sở hữu để gửi cho người quản trị.`,
  },
  {
    title: 'Quyền riêng tư',
    body: `Ứng dụng sử dụng thông tin tài khoản, hồ sơ và hoạt động đọc để cung cấp các chức năng như đăng nhập, giá sách, lịch sử, bình luận và Coin. Cài đặt đọc được lưu trên thiết bị; dữ liệu tài khoản được xử lý bởi Backend của ứng dụng.

Ảnh bạn chọn tải lên được xử lý qua dịch vụ lưu trữ ảnh Cloudinary. Không gửi mật khẩu hoặc mã xác minh trong bình luận. Với yêu cầu liên quan dữ liệu cá nhân, vui lòng liên hệ người quản trị.`,
  },
  {
    title: 'Điều khoản sử dụng',
    body: `Sử dụng tài khoản của bạn và giữ kín thông tin đăng nhập. Không đăng nội dung xúc phạm, spam hoặc thông tin riêng tư của người khác. Không sao chép hay phân phối nội dung khi chưa có quyền sử dụng.

Coin chỉ dùng cho các chức năng trong ứng dụng, không quy đổi thành tiền. Tài khoản và nội dung vi phạm có thể bị quản trị viên khóa hoặc ẩn.`,
  },
  {
    title: 'Liên hệ',
    body: `Kênh hỗ trợ chính thức chưa được thiết lập. Trong thời gian thử nghiệm, vui lòng liên hệ trực tiếp người cung cấp ứng dụng.

Khi báo lỗi, hãy mô tả thao tác và đính kèm ảnh màn hình nếu cần. Không gửi mật khẩu, mã xác minh hoặc token đăng nhập.`,
  },
];

export default function AboutScreen() {
  const colors = useColors();
  const router = useRouter();
  const [expanded, setExpanded] = useState<string | null>('Giới thiệu');
  return (
    <ScreenContainer>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
          style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}
        >
          <ArrowLeft size={23} color={colors.ink} />
        </Pressable>
        <Text
          accessibilityRole="header"
          style={{ color: colors.ink, fontSize: 19, fontWeight: '600' }}
        >
          Thông tin ứng dụng
        </Text>
      </View>
      <View style={{ paddingVertical: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Image
            source={require('../../assets/book-icon.png')}
            style={{ width: 54, height: 54, borderRadius: 14 }}
            accessibilityLabel="Logo ComicApp"
          />
          <View style={{ gap: 4 }}>
            <Text
              style={{ color: colors.ink, fontSize: 25, fontWeight: '700', letterSpacing: -0.7 }}
            >
              ComicApp
            </Text>
            <Text style={{ color: colors.muted, fontSize: 13 }}>Tiểu thuyết & truyện tranh</Text>
          </View>
        </View>
        <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 23 }}>
          Một không gian dành cho việc đọc, lưu giữ và khám phá những câu chuyện.
        </Text>
      </View>
      <View style={{ borderTopWidth: 1, borderColor: colors.border }}>
        {sections.map(({ title, body }) => {
          const open = expanded === title;
          return (
            <View key={title} style={{ borderBottomWidth: 1, borderColor: colors.border }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => setExpanded(open ? null : title)}
                style={{
                  minHeight: 60,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <Text
                  style={{
                    color: open ? colors.primaryForeground : colors.ink,
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  {title}
                </Text>
                {open ? (
                  <ChevronDown size={18} color={colors.muted} />
                ) : (
                  <ChevronRight size={18} color={colors.muted} />
                )}
              </Pressable>
              {open && (
                <Text
                  selectable
                  style={{ color: colors.muted, fontSize: 14, lineHeight: 24, paddingBottom: 20 }}
                >
                  {body}
                </Text>
              )}
            </View>
          );
        })}
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 19, paddingVertical: 8 }}>
        Phiên bản học tập · Thông tin này cần được rà soát trước khi phát hành công khai.
      </Text>
    </ScreenContainer>
  );
}
