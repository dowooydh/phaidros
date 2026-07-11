// 로그인·온보딩 등 인증 흐름의 공통 셸 (탭 바 없음, 중앙 카드).
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-10">
      <div className="mb-8 text-center">
        <p className="text-sm font-medium text-muted-foreground">수학학원</p>
        <h1 className="text-3xl font-bold tracking-tight text-primary">
          파이드로스
        </h1>
      </div>
      {children}
    </div>
  );
}
