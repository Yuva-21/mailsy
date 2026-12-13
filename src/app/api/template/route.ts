const template = `name,email,company,role,researchArea
Maya Chen,maya.chen@stanford.edu,Stanford University,Neuroscience researcher,memory and sleep
Rohan Patel,rohan.patel@iitb.ac.in,IIT Bombay,Robotics PhD,soft robotics
Lena Fischer,lena.fischer@ethz.ch,ETH Zürich,Climate scientist,glacier modelling
`;

export function GET() {
  return new Response(template, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="mailsy-recipients-template.csv"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
