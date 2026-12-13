import Box from "@cloudscape-design/components/box";
import Container from "@cloudscape-design/components/container";
import ContentLayout from "@cloudscape-design/components/content-layout";
import Header from "@cloudscape-design/components/header";

export default function ComingSoon({ title }: { title: string }) {
  return (
    <ContentLayout header={<Header variant="h1">{title}</Header>}>
      <Container header={<Header variant="h2">Coming soon</Header>}>
        <Box color="text-body-secondary">This section is a placeholder in the educational Route 53 console.</Box>
      </Container>
    </ContentLayout>
  );
}
